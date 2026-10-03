import { describe, expect, it } from 'bun:test';
import {
  hasContent,
  requestMessages,
  withoutLastTurn,
  withoutPartialAnswer,
} from '@/features/assistant/services/assistant-chat-messages';
import type { AssistantUIMessage } from '@/features/assistant/types/assistant.types';

function textMessage(
  id: string,
  role: AssistantUIMessage['role'],
  text: string,
): AssistantUIMessage {
  return { id, role, parts: [{ type: 'text', text }] };
}

describe('requestMessages', () => {
  it('bounds history and text while preserving context and excluding references', () => {
    const messages: AssistantUIMessage[] = Array.from({ length: 15 }, (_, index) =>
      textMessage(
        String(index),
        index % 2 === 0 ? 'user' : 'assistant',
        'x'.repeat(index === 14 ? 1_000 : 8_000),
      ),
    );
    messages[13]!.parts.push(
      {
        type: 'data-context',
        data: { intent: 'find-item', query: 'passport', nodeId: 'passport' },
      },
      { type: 'data-reference', data: { id: 'passport', title: 'Passport', path: [] } },
    );
    const request = requestMessages(messages);
    expect(request).toHaveLength(7);
    expect(request[0]?.id).toBe('8');
    expect(request.at(-1)?.parts).toEqual([{ type: 'text', text: 'x'.repeat(1_000) }]);
    expect(request[5]?.parts).toEqual([
      { type: 'text', text: 'x'.repeat(2_000) },
      {
        type: 'data-context',
        data: { intent: 'find-item', query: 'passport', nodeId: 'passport' },
      },
    ]);
    expect(JSON.stringify(request).length).toBeLessThan(24_000);
  });

  it('keeps escaped history within the API serialized body limit', () => {
    const messages: AssistantUIMessage[] = Array.from({ length: 7 }, (_, index) =>
      textMessage(
        String(index),
        index === 6 ? 'user' : 'assistant',
        '\u0000'.repeat(index === 6 ? 1_000 : 2_000),
      ),
    );
    const request = requestMessages(messages);
    expect(JSON.stringify(request).length).toBeLessThanOrEqual(24_000);
    expect(request.at(-1)?.id).toBe('6');
  });
});

describe('failed turns', () => {
  const answered = [textMessage('q1', 'user', 'First'), textMessage('a1', 'assistant', 'Answer')];
  const failed = [
    ...answered,
    textMessage('q2', 'user', 'Second'),
    textMessage('a2', 'assistant', 'Partial'),
  ];

  it('drops the failed question and its partial answer before a new question', () => {
    expect(withoutLastTurn(failed)).toEqual(answered);
  });

  it('hides only the partial answer of a failed question', () => {
    expect(withoutPartialAnswer(failed).map((message) => message.id)).toEqual(['q1', 'a1', 'q2']);
    expect(withoutPartialAnswer(failed.slice(0, 3))).toHaveLength(3);
  });
});

describe('hasContent', () => {
  it('ignores an assistant message that has not streamed anything yet', () => {
    expect(hasContent(textMessage('a', 'assistant', ''))).toBe(false);
    expect(
      hasContent({
        id: 'a',
        role: 'assistant',
        parts: [{ type: 'data-reference', data: { id: 'n', title: 'Node', path: [] } }],
      }),
    ).toBe(true);
  });
});
