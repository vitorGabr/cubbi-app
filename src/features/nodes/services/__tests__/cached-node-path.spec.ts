import { describe, expect, it } from 'bun:test';
import { QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { cachedNodePath } from '@/features/nodes/services/cached-node-path';
import type { NodeDetails, NodeListItem } from '@/features/nodes/types/node.types';

function listItem(id: string, title: string, ancestors: NodeListItem['ancestors']): NodeListItem {
  return {
    id,
    parentId: ancestors.at(-1)?.id ?? null,
    title,
    description: null,
    metadata: {},
    childrenCount: 0,
    sortKey: 'a',
    archivedAt: null,
    createdAt: '2026-08-10T12:00:00.000Z',
    updatedAt: '2026-08-10T12:00:00.000Z',
    thumbnailUrl: null,
    ancestors,
  };
}

const gaveta = listItem('gaveta', 'Gaveta', [
  { id: 'quarto', title: 'Quarto' },
  { id: 'armario', title: 'Armário' },
]);

describe('cachedNodePath', () => {
  it('usa o caminho dos detalhes já abertos', () => {
    const queryClient = new QueryClient();
    const path = [
      { id: 'quarto', title: 'Quarto' },
      { id: 'armario', title: 'Armário' },
    ];
    queryClient.setQueryData<Partial<NodeDetails>>(nodeKeys.bundle('armario'), { path });

    expect(cachedNodePath(queryClient, 'armario')).toEqual(path);
  });

  it('monta o caminho a partir de qualquer lista que já trouxe o item', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(nodeKeys.children('armario'), [gaveta]);

    expect(cachedNodePath(queryClient, 'gaveta')?.map((step) => step.title)).toEqual([
      'Quarto',
      'Armário',
      'Gaveta',
    ]);
  });

  it('avisa que precisa buscar quando nada está salvo', () => {
    expect(cachedNodePath(new QueryClient(), 'gaveta')).toBeUndefined();
  });
});
