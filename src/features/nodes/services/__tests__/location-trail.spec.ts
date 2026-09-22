import { describe, expect, it } from 'bun:test';

import {
  isWithin,
  parentTrail,
  trailLabel,
  trailOf,
} from '@/features/nodes/services/location-trail';

const gaveta = {
  id: 'gaveta',
  title: 'Gaveta',
  ancestors: [
    { id: 'quarto', title: 'Quarto' },
    { id: 'guarda-roupa', title: 'Guarda-roupa' },
  ],
};

describe('trailOf', () => {
  it('termina no próprio lugar, depois de todos os ancestrais', () => {
    expect(trailOf(gaveta).map((step) => step.id)).toEqual(['quarto', 'guarda-roupa', 'gaveta']);
  });
});

describe('isWithin', () => {
  it('bloqueia o próprio item e tudo que está dentro dele', () => {
    expect(isWithin(gaveta, 'gaveta')).toBe(true);
    expect(isWithin(gaveta, 'guarda-roupa')).toBe(true);
  });

  it('libera lugares fora do item e quando nada está bloqueado', () => {
    expect(isWithin(gaveta, 'cozinha')).toBe(false);
    expect(isWithin(gaveta, undefined)).toBe(false);
  });
});

describe('trailLabel', () => {
  it('escreve o caminho do ambiente até o lugar', () => {
    expect(trailLabel(trailOf(gaveta))).toBe('Quarto › Guarda-roupa › Gaveta');
  });
});

describe('parentTrail', () => {
  it('tira o próprio item do caminho devolvido pelos detalhes', () => {
    expect(parentTrail(trailOf(gaveta)).map((step) => step.id)).toEqual(['quarto', 'guarda-roupa']);
  });
});
