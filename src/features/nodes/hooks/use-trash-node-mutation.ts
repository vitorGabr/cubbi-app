import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { trashNode } from '@/features/nodes/services/apis';

/** Exclusão reversível: o node e o conteúdo dele vão para a lixeira. */
export function useTrashNodeMutation(nodeId: string, parentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => trashNode(nodeId),
    onSuccess: async () => {
      // Remove detalhe, filhos e fotos do node de uma vez (mesmo prefixo).
      queryClient.removeQueries({ queryKey: nodeKeys.detail(nodeId) });
      await Promise.all([
        invalidateNodeLists(queryClient, [parentId]),
        queryClient.invalidateQueries({ queryKey: nodeKeys.trash() }),
        queryClient.invalidateQueries({ queryKey: nodeKeys.detail(parentId ?? ''), exact: true }),
      ]);
    },
  });
}
