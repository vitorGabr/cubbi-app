import type { QueryClient } from '@tanstack/react-query';

import { insightsKeys } from '@/features/insights/hooks/insights.keys';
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
    queryClient.invalidateQueries({ queryKey: insightsKeys.all }),
  ]);
}

export function invalidateNodeBundles(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => query.queryKey.at(-1) === 'bundle',
  });
}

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
