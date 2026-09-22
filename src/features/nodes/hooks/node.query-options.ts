import { onlineManager, type QueryClient, queryOptions } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { searchCachedNodes } from '@/features/nodes/services/offline-search';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { isDeviceSearchResult } from '@/shared/lib/query-persist-policy';
import { ApiRequestError } from '@/shared/services/api-error';
import {
  getNode,
  getNodeChildren,
  getNodeDetails,
  getNodeImages,
  getRecentNodes,
  getRootNodes,
  getTrashNodes,
  searchNodes,
} from '@/features/nodes/services/apis';

export function nodeQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: nodeKeys.detail(id),
    queryFn: () => getNode(id),
    enabled: id.length > 0,
  });
}

export function nodeDetailsQueryOptions(nodeId: string, queryClient: QueryClient) {
  return queryOptions({
    queryKey: nodeKeys.bundle(nodeId),
    queryFn: async () => {
      const details = await getNodeDetails(nodeId);

      queryClient.setQueryData(nodeKeys.detail(nodeId), details.node);
      queryClient.setQueryData(nodeKeys.images(nodeId), details.images);
      queryClient.setQueryData(nodeKeys.properties(nodeId), details.properties);
      queryClient.setQueryData(reminderKeys.list(nodeId), details.reminders);

      return details;
    },
  });
}

export function nodeChildrenQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: nodeKeys.children(id),
    queryFn: () => getNodeChildren(id),
    enabled: id.length > 0,
  });
}

export function nodeImagesQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.images(nodeId),
    queryFn: () => getNodeImages(nodeId),
    staleTime: 10 * 60_000,
  });
}

export function nodeSearchQueryOptions(query: string, queryClient: QueryClient, rootId?: string) {
  return queryOptions({
    queryKey: nodeKeys.search(query, rootId),
    queryFn: async ({ signal }) => {
      if (!onlineManager.isOnline()) {
        return searchCachedNodes(queryClient, query, rootId);
      }

      try {
        return await searchNodes(query, { rootId, signal });
      } catch (error) {
        if (error instanceof ApiRequestError && error.code === 'network-error') {
          return searchCachedNodes(queryClient, query, rootId);
        }

        throw error;
      }
    },

    enabled: query.length > 0,
    networkMode: 'always',
    staleTime: (cached) => (isDeviceSearchResult(cached.state.data) ? 0 : 60_000),
  });
}

export function rootNodesQueryOptions() {
  return queryOptions({
    queryKey: nodeKeys.roots(),
    queryFn: getRootNodes,
  });
}

export function recentNodesQueryOptions(limit: number) {
  return queryOptions({
    queryKey: nodeKeys.recent(limit),
    queryFn: () => getRecentNodes(limit),
    staleTime: 60_000,
  });
}

export function trashNodesQueryOptions() {
  return queryOptions({
    queryKey: nodeKeys.trash(),
    queryFn: getTrashNodes,
  });
}
