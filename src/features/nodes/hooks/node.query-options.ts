import { type QueryClient, queryOptions } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import {
  getMostVisitedNodes,
  getNode,
  getNodeChildren,
  getNodeDetails,
  getNodeImages,
  getNodePath,
  getRecentNodes,
  getRootNodes,
  getTrashNodes,
  getUnfiledNodesCount,
  searchNodes,
} from '@/features/nodes/services/apis';

export function nodeQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.detail(nodeId),
    queryFn: () => getNode(nodeId),
    enabled: nodeId.length > 0,
  });
}

/**
 * Consulta única da tela de detalhe. Depois de buscar, semeia `detail`, `path`,
 * `images` e a lista de lembretes: as invalidações de cada mutação e as outras
 * telas continuam falando com as chaves individuais, sem saber do agregado.
 */
export function nodeDetailsQueryOptions(nodeId: string, queryClient: QueryClient) {
  return queryOptions({
    queryKey: nodeKeys.bundle(nodeId),
    queryFn: async () => {
      const details = await getNodeDetails(nodeId);

      queryClient.setQueryData(nodeKeys.detail(nodeId), details.node);
      queryClient.setQueryData(nodeKeys.path(nodeId), details.path);
      queryClient.setQueryData(nodeKeys.images(nodeId), details.images);
      queryClient.setQueryData(reminderKeys.list(nodeId), details.reminders);

      return details;
    },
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

export function nodePathQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: nodeKeys.path(nodeId),
    queryFn: () => getNodePath(nodeId),
    enabled: nodeId.length > 0,
    // O caminho só muda num move, que já invalida `paths()`. Sem isso a semente
    // vinda de `nodeDetailsQueryOptions` nasceria velha e refaria a chamada.
    staleTime: 10 * 60_000,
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

/** Sem `rootId` a busca varre tudo o que o usuário tem; com ele fica presa àquela subárvore. */
export function nodeSearchQueryOptions(query: string, rootId?: string) {
  return queryOptions({
    queryKey: nodeKeys.search(query, rootId),
    queryFn: ({ signal }) => searchNodes(query, { rootId, signal }),
    // `q` tem mínimo de 1 caractere no servidor; abaixo disso nem chamamos.
    enabled: query.length > 0,
    staleTime: 60_000,
  });
}

/** `onlyFolders` esconde as raízes vazias — inclusive um espaço criado agora, que ainda não tem nada dentro. */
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

export function mostVisitedNodesQueryOptions(limit: number) {
  return queryOptions({
    queryKey: nodeKeys.mostVisitedList(limit),
    queryFn: () => getMostVisitedNodes(limit),
    staleTime: 60_000,
  });
}

export function unfiledNodesCountQueryOptions() {
  return queryOptions({
    queryKey: nodeKeys.unfiledCount(),
    queryFn: getUnfiledNodesCount,
    staleTime: 60_000,
  });
}

export function trashNodesQueryOptions() {
  return queryOptions({
    queryKey: nodeKeys.trash(),
    queryFn: getTrashNodes,
  });
}
