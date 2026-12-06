import { describe, expect, it } from 'bun:test';

import {
  bibiPose,
  isEnvironmentReference,
  primaryReferences,
  referenceLocation,
} from '@/features/assistant/services/assistant-conversation';
import type { AssistantReference } from '@/features/assistant/types/assistant.types';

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
    expect(bibiPose({ ...idle, started: true })).toBe('neutra');
  });

  it('listens while the user types', () => {
    expect(bibiPose({ ...idle, typing: true })).toBe('ouvindo');
  });

  it('prefers searching over everything else', () => {
    expect(bibiPose({ pending: true, reaction: 'comemorando', typing: true, started: true })).toBe(
      'procurando',
    );
  });

  it('shows the latest reaction', () => {
    expect(bibiPose({ ...idle, reaction: 'comemorando', typing: true })).toBe('comemorando');
  });
});
