import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  invalidateNodeBundles,
  invalidateNodeLists,
} from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { moveNode } from '@/features/nodes/services/apis';
import type { MoveNodeInput } from '@/features/nodes/types/node.types';
import { haptics } from '@/shared/lib/haptics';

export function useMoveNodeMutation(nodeId: string, oldParentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MoveNodeInput) => moveNode(nodeId, input),
    onError: haptics.error,
    onSuccess: async (node) => {
      haptics.success();
      queryClient.setQueryData(nodeKeys.detail(nodeId), node);

      await Promise.all([
        invalidateNodeLists(queryClient, [oldParentId, node.parentId]),
        invalidateNodeBundles(queryClient),
      ]);
    },
  });
}
