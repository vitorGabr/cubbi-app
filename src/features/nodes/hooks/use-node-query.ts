import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  mostVisitedNodesQueryOptions,
  nodeChildrenQueryOptions,
  nodeDetailsQueryOptions,
  nodeImagesQueryOptions,
  nodePathQueryOptions,
  nodeQueryOptions,
  recentNodesQueryOptions,
  rootNodesQueryOptions,
  trashNodesQueryOptions,
  unfiledNodesCountQueryOptions,
} from '@/features/nodes/hooks/node.query-options';

export function useNodeQuery(nodeId: string | undefined) {
  return useQuery(nodeQueryOptions(nodeId));
}

export function useNodeDetailsQuery(nodeId: string | undefined) {
  const queryClient = useQueryClient();

  return useQuery(nodeDetailsQueryOptions(nodeId, queryClient));
}

export function useNodeChildrenQuery(nodeId: string | undefined) {
  return useQuery(nodeChildrenQueryOptions(nodeId));
}

export function useRootNodesQuery(onlyFolders = false) {
  return useQuery(rootNodesQueryOptions(onlyFolders));
}

export function useNodePathQuery(nodeId: string | undefined) {
  return useQuery(nodePathQueryOptions(nodeId));
}

export function useNodeImagesQuery(nodeId: string | undefined) {
  return useQuery(nodeImagesQueryOptions(nodeId));
}

export function useTrashNodesQuery() {
  return useQuery(trashNodesQueryOptions());
}

export function useRecentNodesQuery(limit: number) {
  return useQuery(recentNodesQueryOptions(limit));
}

export function useMostVisitedNodesQuery(limit: number) {
  return useQuery(mostVisitedNodesQueryOptions(limit));
}

export function useUnfiledNodesCountQuery() {
  return useQuery(unfiledNodesCountQueryOptions());
}
