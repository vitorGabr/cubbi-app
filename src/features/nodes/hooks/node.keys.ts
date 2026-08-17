export const nodeKeys = {
  all: ['nodes'] as const,
  /** Nodes sem pai — a lista de inventários. */
  roots: () => [...nodeKeys.all, 'roots'] as const,
  trash: () => [...nodeKeys.all, 'trash'] as const,
  details: () => [...nodeKeys.all, 'detail'] as const,
  detail: (nodeId: string) => [...nodeKeys.details(), nodeId] as const,
  /** Sob `detail` de propósito: apagar o node invalida filhos e fotos junto. */
  children: (nodeId: string) => [...nodeKeys.detail(nodeId), 'children'] as const,
  trees: () => [...nodeKeys.all, 'tree'] as const,
  tree: (nodeId: string) => [...nodeKeys.trees(), nodeId] as const,
  images: (nodeId: string) => [...nodeKeys.detail(nodeId), 'images'] as const,
  paths: () => [...nodeKeys.all, 'path'] as const,
  path: (nodeId: string) => [...nodeKeys.paths(), nodeId] as const,
  searches: () => [...nodeKeys.all, 'search'] as const,
  search: (inventoryId: string, query: string) =>
    [...nodeKeys.searches(), inventoryId, query] as const,
};

/** Lista que contém os filhos de `parentId`; na raiz é a lista de inventários. */
export function nodeListKey(parentId: string | null) {
  return parentId ? nodeKeys.children(parentId) : nodeKeys.roots();
}
