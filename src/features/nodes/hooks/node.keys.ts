export const nodeKeys = {
  all: ['nodes'] as const,

  roots: () => [...nodeKeys.all, 'roots'] as const,
  rootList: (onlyFolders: boolean) => [...nodeKeys.roots(), { onlyFolders }] as const,
  trash: () => [...nodeKeys.all, 'trash'] as const,

  recents: () => [...nodeKeys.all, 'recent'] as const,
  recent: (limit: number) => [...nodeKeys.recents(), limit] as const,
  details: () => [...nodeKeys.all, 'detail'] as const,
  detail: (nodeId: string) => [...nodeKeys.details(), nodeId] as const,

  bundle: (nodeId: string) => [...nodeKeys.detail(nodeId), 'bundle'] as const,

  children: (nodeId: string) => [...nodeKeys.detail(nodeId), 'children'] as const,
  images: (nodeId: string) => [...nodeKeys.detail(nodeId), 'images'] as const,
  paths: () => [...nodeKeys.all, 'path'] as const,
  path: (nodeId: string) => [...nodeKeys.paths(), nodeId] as const,
  searches: () => [...nodeKeys.all, 'search'] as const,

  search: (query: string, rootId?: string) =>
    [...nodeKeys.searches(), rootId ?? 'all', query] as const,
};

export function nodeListKey(parentId: string | null) {
  return parentId ? nodeKeys.children(parentId) : nodeKeys.roots();
}
