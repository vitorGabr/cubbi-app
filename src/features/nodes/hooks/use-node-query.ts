import { useQuery } from '@tanstack/react-query';

import {
  nodeChildrenQueryOptions,
  nodeImagesQueryOptions,
  nodePathQueryOptions,
  nodeQueryOptions,
  nodeSearchQueryOptions,
  trashNodesQueryOptions,
} from '@/features/nodes/hooks/node.query-options';

export function useNodeQuery(nodeId: string) {
  return useQuery(nodeQueryOptions(nodeId));
}

export function useNodeChildrenQuery(nodeId: string) {
  return useQuery(nodeChildrenQueryOptions(nodeId));
}

export function useNodePathQuery(nodeId: string) {
  return useQuery(nodePathQueryOptions(nodeId));
}

export function useNodeImagesQuery(nodeId: string) {
  return useQuery(nodeImagesQueryOptions(nodeId));
}

export function useNodeSearchQuery(inventoryId: string, query: string) {
  return useQuery(nodeSearchQueryOptions(inventoryId, query));
}

export function useTrashNodesQuery() {
  return useQuery(trashNodesQueryOptions());
}
