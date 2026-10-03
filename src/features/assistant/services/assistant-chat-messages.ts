import type {
  AssistantReference,
  AssistantUIMessage,
} from '@/features/assistant/types/assistant.types';

const HISTORY_MESSAGE_LIMIT = 7;
const HISTORY_TEXT_LIMIT = 2_000;
const SERIALIZED_HISTORY_LIMIT = 24_000;

export function messageText(message: AssistantUIMessage): string {
  return message.parts.flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('');
}

export function messageReferences(message: AssistantUIMessage): AssistantReference[] {
  return message.parts.flatMap((part) => (part.type === 'data-reference' ? [part.data] : []));
}

export function hasContent(message: AssistantUIMessage): boolean {
  return messageText(message).length > 0 || messageReferences(message).length > 0;
}

export function withoutLastTurn(messages: AssistantUIMessage[]): AssistantUIMessage[] {
  return messages.slice(
    0,
    Math.max(
      messages.findLastIndex((message) => message.role === 'user'),
      0,
    ),
  );
}

export function withoutPartialAnswer(messages: AssistantUIMessage[]): AssistantUIMessage[] {
  return messages.at(-1)?.role === 'assistant' ? messages.slice(0, -1) : messages;
}

export function requestMessages(messages: readonly AssistantUIMessage[]): AssistantUIMessage[] {
  const bounded = messages.slice(-HISTORY_MESSAGE_LIMIT).map<AssistantUIMessage>((message) => ({
    id: message.id,
    role: message.role,
    parts: [
      { type: 'text', text: messageText(message).slice(0, HISTORY_TEXT_LIMIT) },
      ...message.parts.filter((part) => part.type === 'data-context').slice(-1),
    ],
  }));
  while (bounded.length > 1 && JSON.stringify(bounded).length > SERIALIZED_HISTORY_LIMIT) {
    bounded.shift();
  }
  return bounded;
}
