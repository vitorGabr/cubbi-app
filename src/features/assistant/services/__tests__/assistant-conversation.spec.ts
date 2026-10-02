import { describe, expect, it } from 'bun:test';

import {
  ASSISTANT_HISTORY_LIMIT,
  ASSISTANT_TURN_MAX_LENGTH,
  bibiPose,
  conversationHistory,
  historyBefore,
  isEnvironmentReference,
  primaryReferences,
  referenceLocation,
  searchingPlaces,
} from '@/features/assistant/services/assistant-conversation';
import type {
  AssistantMessage,
  AssistantReference,
} from '@/features/assistant/types/assistant.types';

const casa = { id: 'casa', title: 'Casa' };
const entrada = { id: 'entrada', title: 'Entrada' };
const aparador = { id: 'aparador', title: 'Aparador' };
const chave = { id: 'chave', title: 'Chave reserva' };

const chaveReference: AssistantReference = {
  ...chave,
  path: [casa, entrada, aparador, chave],
};
const aparadorReference: AssistantReference = {
  ...aparador,
  path: [casa, entrada, aparador],
};

describe('conversationHistory', () => {
  it('maps user and assistant messages to turns', () => {
    const messages: AssistantMessage[] = [
      { id: '1', kind: 'user', text: 'Onde tá a chave?' },
      { id: '2', kind: 'assistant', text: 'No aparador.', references: [] },
    ];

    expect(conversationHistory(messages)).toEqual([
      { role: 'user', content: 'Onde tá a chave?' },
      { role: 'assistant', content: 'No aparador.' },
    ]);
  });

  it('drops failed questions together with their errors', () => {
    const messages: AssistantMessage[] = [
      { id: '1', kind: 'user', text: 'Onde tá a chave?' },
      { id: '2', kind: 'error', text: 'Falhou', prompt: 'Onde tá a chave?' },
      { id: '3', kind: 'user', text: 'E o passaporte?' },
    ];

    expect(conversationHistory(messages)).toEqual([{ role: 'user', content: 'E o passaporte?' }]);
  });

  it('keeps only the latest turns and trims long ones', () => {
    const messages: AssistantMessage[] = Array.from({ length: 14 }, (_, index) => ({
      id: String(index),
      kind: 'user',
      text: index === 13 ? 'x'.repeat(ASSISTANT_TURN_MAX_LENGTH + 10) : `pergunta ${index}`,
    }));

    const history = conversationHistory(messages);

    expect(history).toHaveLength(ASSISTANT_HISTORY_LIMIT);
    expect(history[0]?.content).toBe('pergunta 4');
    expect(history.at(-1)?.content).toHaveLength(ASSISTANT_TURN_MAX_LENGTH);
  });
});

describe('historyBefore', () => {
  it('returns only the turns before the given message', () => {
    const messages: AssistantMessage[] = [
      { id: '1', kind: 'user', text: 'Oi' },
      { id: '2', kind: 'assistant', text: 'Oi!', references: [] },
      { id: '3', kind: 'user', text: 'Onde tá a chave?' },
      { id: '4', kind: 'error', text: 'Falhou', prompt: 'Onde tá a chave?' },
    ];

    expect(historyBefore(messages, '3')).toEqual([
      { role: 'user', content: 'Oi' },
      { role: 'assistant', content: 'Oi!' },
    ]);
  });
});

describe('primaryReferences', () => {
  it('hides references that are ancestors of another reference', () => {
    expect(primaryReferences([aparadorReference, chaveReference])).toEqual([chaveReference]);
  });

  it('keeps unrelated references', () => {
    const fone: AssistantReference = {
      id: 'fone',
      title: 'Fone',
      path: [casa, { id: 'quarto', title: 'Quarto' }, { id: 'fone', title: 'Fone' }],
    };

    expect(primaryReferences([chaveReference, fone])).toEqual([chaveReference, fone]);
  });
});

describe('reference helpers', () => {
  it('lists the location without the referenced node', () => {
    expect(referenceLocation(chaveReference)).toEqual(['Casa', 'Entrada', 'Aparador']);
  });

  it('detects environments by their path depth', () => {
    expect(isEnvironmentReference({ ...casa, path: [casa] })).toBe(true);
    expect(isEnvironmentReference(chaveReference)).toBe(false);
  });
});

describe('bibiPose', () => {
  const idle = { pending: false, reaction: null, typing: false, started: false };

  it('waves before the conversation starts', () => {
    expect(bibiPose(idle)).toBe('oi');
  });

  it('rests after the conversation starts', () => {
    expect(bibiPose({ ...idle, started: true })).toBe('neutro');
  });

  it('listens while the user types', () => {
    expect(bibiPose({ ...idle, typing: true })).toBe('ouvindo');
  });

  it('prefers searching over everything else', () => {
    expect(bibiPose({ pending: true, reaction: 'achou', typing: true, started: true })).toBe(
      'procurando',
    );
  });

  it('shows the latest reaction', () => {
    expect(bibiPose({ ...idle, reaction: 'achou', typing: true })).toBe('achou');
  });
});

describe('searchingPlaces', () => {
  it('removes blanks and duplicates', () => {
    expect(searchingPlaces(['Quarto', ' ', 'Sala', 'Quarto'])).toEqual(['Quarto', 'Sala']);
  });
});
