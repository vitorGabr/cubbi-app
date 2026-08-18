import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  invalidateNodeBundles,
  invalidateNodeLists,
} from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { moveNode } from '@/features/nodes/services/apis';
import type { MoveNodeInput } from '@/features/nodes/types/node.types';

export function useMoveNodeMutation(nodeId: string, oldParentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MoveNodeInput) => moveNode(nodeId, input),
    onSuccess: async (node) => {
      queryClient.setQueryData(nodeKeys.detail(nodeId), node);
      // Mover troca o caminho do node e de tudo que está guardado dentro dele.
      await Promise.all([
        invalidateNodeLists(queryClient, [oldParentId, node.parentId]),
        queryClient.invalidateQueries({ queryKey: nodeKeys.paths() }),
        invalidateNodeBundles(queryClient),
      ]);
    },
  });
}
