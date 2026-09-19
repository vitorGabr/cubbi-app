import type { QueryClient } from '@tanstack/react-query';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';

export function invalidateNodeLists(
  queryClient: QueryClient,
  parentIds: (string | null)[],
): Promise<void[]> {
  const unique = [...new Set(parentIds)];

  return Promise.all([
    ...unique.map((parentId) => queryClient.invalidateQueries({ queryKey: nodeListKey(parentId) })),
    queryClient.invalidateQueries({ queryKey: nodeKeys.searches() }),

    queryClient.invalidateQueries({ queryKey: nodeKeys.recents() }),
  ]);
}

export function invalidateNodeBundles(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => query.queryKey.at(-1) === 'bundle',
  });
}

/**
 * Invalida o detalhe e o bundle de um nó pai (sem tocar em filhos/imagens),
 * para refletir `childrenCount` e histórico depois de criar, arquivar ou
 * restaurar um filho.
 */
export function invalidateParentNode(
  queryClient: QueryClient,
  parentId: string | null,
): Promise<void[]> {
  if (!parentId) {
    return Promise.resolve([]);
  }

  return Promise.all([
    queryClient.invalidateQueries({ queryKey: nodeKeys.detail(parentId), exact: true }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.bundle(parentId) }),
  ]);
}
