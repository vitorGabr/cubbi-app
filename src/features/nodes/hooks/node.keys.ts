export const nodeKeys = {
  all: ['nodes'] as const,
  /** Nodes sem pai — o topo da árvore. Prefixo das variantes de `rootList`. */
  roots: () => [...nodeKeys.all, 'roots'] as const,
  rootList: (onlyFolders: boolean) => [...nodeKeys.roots(), { onlyFolders }] as const,
  trash: () => [...nodeKeys.all, 'trash'] as const,
  /** Feeds da Home. Vêm do usuário inteiro, não de um espaço: por isso ficam fora de `detail`. */
  recents: () => [...nodeKeys.all, 'recent'] as const,
  recent: (limit: number) => [...nodeKeys.recents(), limit] as const,
  mostVisited: () => [...nodeKeys.all, 'most-visited'] as const,
  mostVisitedList: (limit: number) => [...nodeKeys.mostVisited(), limit] as const,
  unfiledCount: () => [...nodeKeys.all, 'unfiled', 'count'] as const,
  details: () => [...nodeKeys.all, 'detail'] as const,
  detail: (nodeId: string) => [...nodeKeys.details(), nodeId] as const,
  /** Payload agregado da tela de detalhe. Sob `detail` para cair junto com o node. */
  bundle: (nodeId: string) => [...nodeKeys.detail(nodeId), 'bundle'] as const,
  /** Sob `detail` de propósito: apagar o node invalida filhos e fotos junto. */
  children: (nodeId: string) => [...nodeKeys.detail(nodeId), 'children'] as const,
  images: (nodeId: string) => [...nodeKeys.detail(nodeId), 'images'] as const,
  paths: () => [...nodeKeys.all, 'path'] as const,
  path: (nodeId: string) => [...nodeKeys.paths(), nodeId] as const,
  searches: () => [...nodeKeys.all, 'search'] as const,
  /** `rootId` ausente é a busca global; o rótulo `all` mantém a chave sempre com o mesmo formato. */
  search: (query: string, rootId?: string) =>
    [...nodeKeys.searches(), rootId ?? 'all', query] as const,
};

/** Lista que contém os filhos de `parentId`; sem pai é a lista do topo. */
export function nodeListKey(parentId: string | null) {
  return parentId ? nodeKeys.children(parentId) : nodeKeys.roots();
}
