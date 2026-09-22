import { describe, expect, it } from 'bun:test';

import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import type { NodeListItem } from '@/features/nodes/types/node.types';

function node(id: string, title: string, parentId: string | null): NodeListItem {
  return {
    id,
    parentId,
    title,
    description: null,
    metadata: {},
    childrenCount: 0,
    sortKey: 'a',
    archivedAt: null,
    createdAt: '2026-08-10T12:00:00.000Z',
    updatedAt: '2026-08-10T12:00:00.000Z',
    thumbnailUrl: null,
    ancestors: [],
  };
}

const quarto = node('quarto', 'Quarto', null);
const comoda = node('comoda', 'Cômoda', 'quarto');
const gaveta = node('gaveta', '1ª gaveta', 'comoda');
const chave = node('chave', 'Chave reserva', 'gaveta');

describe('nodeLocationLabel', () => {
  it('usa o caminho que a API manda junto com o item', () => {
    const passaporte = {
      ...node('passaporte', 'Passaporte', 'caixa'),
      ancestors: [
        { id: 'quarto', title: 'Quarto' },
        { id: 'caixa', title: 'Caixa azul' },
      ],
    };

    expect(nodeLocationLabel(passaporte, buildNodeIndex())).toBe('Quarto · Caixa azul');
  });

  it('escreve o caminho do topo até o pai direto do item', () => {
    const index = buildNodeIndex([quarto, comoda, gaveta, chave]);

    expect(nodeLocationLabel(chave, index)).toBe('Quarto · Cômoda · 1ª gaveta');
  });

  it('avisa que o item do topo não está guardado em nenhum lugar', () => {
    expect(nodeLocationLabel(quarto, buildNodeIndex([quarto]))).toBe('Sem local');
  });

  it('não afirma nada quando os títulos dos ancestrais não estão em mãos', () => {
    expect(nodeLocationLabel(chave, buildNodeIndex([chave]))).toBe('');
  });

  it('mostra só o trecho conhecido quando o caminho quebra no meio', () => {
    const index = buildNodeIndex([gaveta, chave]);

    expect(nodeLocationLabel(chave, index)).toBe('1ª gaveta');
  });

  it('junta listas diferentes no mesmo índice e ignora as ausentes', () => {
    const index = buildNodeIndex([quarto, comoda], undefined, [gaveta]);

    expect(nodeLocationLabel(chave, index)).toBe('Quarto · Cômoda · 1ª gaveta');
  });

  it('interrompe a subida quando a árvore volta em si mesma', () => {
    const filho = node('filho', 'Filho', 'pai');
    const pai = node('pai', 'Pai', 'filho');
    const label = nodeLocationLabel(filho, buildNodeIndex([filho, pai]));

    expect(label.split(' · ').length).toBe(24);
  });
});
