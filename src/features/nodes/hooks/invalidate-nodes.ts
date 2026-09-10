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
