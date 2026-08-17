import { useQuery } from '@tanstack/react-query';

import {
  nodeChildrenQueryOptions,
  nodeDescendantsQueryOptions,
  nodeImagesQueryOptions,
  nodePathQueryOptions,
  nodeQueryOptions,
  trashNodesQueryOptions,
} from '@/features/nodes/hooks/node.query-options';

export function useNodeQuery(nodeId: string) {
  return useQuery(nodeQueryOptions(nodeId));
}

export function useNodeChildrenQuery(nodeId: string) {
  return useQuery(nodeChildrenQueryOptions(nodeId));
}

export function useNodeDescendantsQuery(nodeId: string) {
  return useQuery(nodeDescendantsQueryOptions(nodeId));
}

export function useNodePathQuery(nodeId: string) {
  return useQuery(nodePathQueryOptions(nodeId));
}

export function useNodeImagesQuery(nodeId: string) {
  return useQuery(nodeImagesQueryOptions(nodeId));
}

export function useTrashNodesQuery() {
  return useQuery(trashNodesQueryOptions());
}
