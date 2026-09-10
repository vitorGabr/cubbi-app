import { describe, expect, it } from 'bun:test';

import { buildHistoryEntries } from '@/features/nodes/services/item-history';

const createdAt = '2026-03-12T12:00:00.000Z';

describe('histórico do item', () => {
  it('sem mudanças, mostra só o cadastro no ambiente atual', () => {
    const entries = buildHistoryEntries([], createdAt, 'Sala');

    expect(entries).toHaveLength(1);
    expect(entries[0]?.title).toBe('Cadastrado em Sala');
  });

  it('lista as mudanças e usa a origem da mais antiga como local do cadastro', () => {
    const entries = buildHistoryEntries(
      [
        {
          id: 'm2',
          fromParent: { id: 'b', title: 'Quarto' },
          toParent: { id: 'c', title: 'Guarda-roupa' },
          movedAt: '2026-05-02T12:00:00.000Z',
        },
        {
          id: 'm1',
          fromParent: { id: 'a', title: 'Sala' },
          toParent: { id: 'b', title: 'Quarto' },
          movedAt: '2026-04-01T12:00:00.000Z',
        },
      ],
      createdAt,
      'Guarda-roupa',
    );

    expect(entries.map((entry) => entry.title)).toEqual([
      'Movido para Guarda-roupa',
      'Movido para Quarto',
      'Cadastrado em Sala',
    ]);
  });

  it('descreve a saída para o topo da árvore', () => {
    const entries = buildHistoryEntries(
      [{ id: 'm1', fromParent: { id: 'a', title: 'Sala' }, toParent: null, movedAt: createdAt }],
      createdAt,
      null,
    );

    expect(entries[0]?.title).toBe('Movido para fora de um ambiente');
  });
});
