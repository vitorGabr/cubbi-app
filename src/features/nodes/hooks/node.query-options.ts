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

/**
 * `nodeId` chega opcional porque `useLocalSearchParams` devolve `undefined`
 * enquanto a rota ainda não tem o segmento — acontece nos sheets declarados no
 * layout e ao voltar de um deep link. Sem sessão de params a query só fica
 * desabilitada; antes disso estourava lendo `.length` de `undefined`.
 */
export function nodeQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: nodeKeys.detail(id),
    queryFn: () => getNode(id),
    enabled: id.length > 0,
  });
}

/**
 * Consulta única da tela de detalhe. Depois de buscar, semeia `detail`, `path`,
 * `images` e a lista de lembretes: as invalidações de cada mutação e as outras
 * telas continuam falando com as chaves individuais, sem saber do agregado.
 */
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
    // O caminho só muda num move, que já invalida `paths()`. Sem isso a semente
    // vinda de `nodeDetailsQueryOptions` nasceria velha e refaria a chamada.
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

/** Sem `rootId` a busca varre tudo o que o usuário tem; com ele fica presa àquela subárvore. */
export function nodeSearchQueryOptions(query: string | undefined, rootId?: string) {
  const term = query ?? '';

  return queryOptions({
    queryKey: nodeKeys.search(term, rootId),
    queryFn: ({ signal }) => searchNodes(term, { rootId, signal }),
    // `q` tem mínimo de 1 caractere no servidor; abaixo disso nem chamamos.
    enabled: term.length > 0,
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
