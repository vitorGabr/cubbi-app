import { type QueryClient, queryOptions } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import {
  getNode,
  getNodeChildren,
  getNodeDetails,
  getNodeImages,
  getNodePath,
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

export function nodeDetailsQueryOptions(nodeId: string | undefined, queryClient: QueryClient) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: nodeKeys.bundle(id),
    queryFn: async () => {
      const details = await getNodeDetails(id);

      queryClient.setQueryData(nodeKeys.detail(id), details.node);
      queryClient.setQueryData(nodeKeys.path(id), details.path);
      queryClient.setQueryData(nodeKeys.images(id), details.images);
      queryClient.setQueryData(reminderKeys.list(id), details.reminders);

      return details;
    },
    enabled: id.length > 0,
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

export function nodePathQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: nodeKeys.path(id),
    queryFn: () => getNodePath(id),
    enabled: id.length > 0,

    staleTime: 10 * 60_000,
  });
}

export function nodeImagesQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: nodeKeys.images(id),
    queryFn: () => getNodeImages(id),
    enabled: id.length > 0,
    staleTime: 10 * 60_000,
  });
}

export function nodeSearchQueryOptions(query: string | undefined, rootId?: string) {
  const term = query ?? '';

  return queryOptions({
    queryKey: nodeKeys.search(term, rootId),
    queryFn: ({ signal }) => searchNodes(term, { rootId, signal }),

    enabled: term.length > 0,
    staleTime: 60_000,
  });
}

export function rootNodesQueryOptions(onlyFolders = false) {
  return queryOptions({
    queryKey: nodeKeys.rootList(onlyFolders),
    queryFn: () => getRootNodes({ onlyFolders }),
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
