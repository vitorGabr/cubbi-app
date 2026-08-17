import { queryOptions } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import {
  getNode,
  getNodeChildren,
  getNodeImages,
  getNodePath,
  getTrashNodes,
  searchNodes,
} from '@/features/nodes/services/apis';

export function nodeQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.detail(nodeId),
    queryFn: () => getNode(nodeId),
    enabled: nodeId.length > 0,
  });
}

export function nodeChildrenQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.children(nodeId),
    queryFn: () => getNodeChildren(nodeId),
    enabled: nodeId.length > 0,
  });
}

export function nodeDescendantsQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.tree(nodeId),
    queryFn: () => getNodeChildren(nodeId, { recursive: true }),
    enabled: nodeId.length > 0,
  });
}

export function nodePathQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.path(nodeId),
    queryFn: () => getNodePath(nodeId),
    enabled: nodeId.length > 0,
  });
}

export function nodeImagesQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.images(nodeId),
    queryFn: () => getNodeImages(nodeId),
    enabled: nodeId.length > 0,
    staleTime: 10 * 60_000,
  });
}

export function nodeSearchQueryOptions(inventoryId: string, query: string) {
  return queryOptions({
    queryKey: nodeKeys.search(inventoryId, query),
    queryFn: ({ signal }) => searchNodes(inventoryId, query, { signal }),
    // `q` tem mínimo de 1 caractere no servidor; abaixo disso nem chamamos.
    enabled: inventoryId.length > 0 && query.length > 0,
    staleTime: 60_000,
  });
}

export function trashNodesQueryOptions() {
  return queryOptions({
    queryKey: nodeKeys.trash(),
    queryFn: getTrashNodes,
  });
}
