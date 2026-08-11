import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { trashNode } from '@/features/nodes/services/apis';

function settleTrashedNode(
  queryClient: QueryClient,
  nodeId: string,
  parentId: string | null,
): Promise<unknown> {
  // Remove detalhe, filhos e fotos do node de uma vez (mesmo prefixo).
  queryClient.removeQueries({ queryKey: nodeKeys.detail(nodeId) });

  return Promise.all([
    invalidateNodeLists(queryClient, [parentId]),
    queryClient.invalidateQueries({ queryKey: nodeKeys.trash() }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.detail(parentId ?? ''), exact: true }),
  ]);
}

/** Exclusão reversível: o node e o conteúdo dele vão para a lixeira. */
export function useTrashNodeMutation(nodeId: string, parentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => trashNode(nodeId),
    onSuccess: () => settleTrashedNode(queryClient, nodeId, parentId),
  });
}

/**
 * Mesma exclusão, mas com o node escolhido só na hora do disparo — usada nas
 * listagens, onde o alvo só é conhecido depois do toque longo.
 */
export function useTrashNodeItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (node: { id: string; parentId: string | null }) => trashNode(node.id),
    onSuccess: (_, node) => settleTrashedNode(queryClient, node.id, node.parentId),
  });
}
