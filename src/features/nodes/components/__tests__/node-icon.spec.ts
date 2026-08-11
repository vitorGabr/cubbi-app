import { describe, expect, it } from 'bun:test';

import { nodeContentsLabel, nodeIconFor } from '@/features/nodes/components/node-icon';

describe('nodeIconFor', () => {
  it('mostra pasta quando o node guarda alguma coisa', () => {
    expect(nodeIconFor(1)).toBe('folder');
    expect(nodeIconFor(42)).toBe('folder');
  });

  it('mostra item quando o node está vazio', () => {
    expect(nodeIconFor(0)).toBe('item');
  });
});

describe('nodeContentsLabel', () => {
  it('avisa quando não há nada guardado', () => {
    expect(nodeContentsLabel(0)).toBe('Nada guardado dentro');
  });

  it('usa singular para um único item', () => {
    expect(nodeContentsLabel(1)).toBe('1 item guardado');
  });

  it('usa plural a partir de dois itens', () => {
    expect(nodeContentsLabel(7)).toBe('7 itens guardados');
  });
});
