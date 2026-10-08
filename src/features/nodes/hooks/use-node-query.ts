import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  nodeChildrenQueryOptions,
  nodeDetailsQueryOptions,
  nodeImagesQueryOptions,
  nodeQueryOptions,
  recentNodesQueryOptions,
  rootNodesQueryOptions,
} from '@/features/nodes/hooks/node.query-options';

export function useNodeQuery(nodeId: string | undefined) {
  return useQuery(nodeQueryOptions(nodeId));
}

export function useNodeDetailsQuery(nodeId: string) {
  const queryClient = useQueryClient();

  return useQuery(nodeDetailsQueryOptions(nodeId, queryClient));
}

export function useNodeChildrenQuery(nodeId: string | undefined) {
  return useQuery(nodeChildrenQueryOptions(nodeId));
}

export function useRootNodesQuery() {
  return useQuery(rootNodesQueryOptions());
}

export function useNodeImagesQuery(nodeId: string) {
  return useQuery(nodeImagesQueryOptions(nodeId));
}

export function useRecentNodesQuery(limit: number) {
  return useQuery(recentNodesQueryOptions(limit));
}
