import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  invalidateNodeBundles,
  invalidateNodeLists,
} from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { updateNode } from '@/features/nodes/services/apis';
import type { UpdateNodeInput } from '@/features/nodes/types/node.types';

export function useUpdateNodeMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateNodeInput) => updateNode(nodeId, input),
    onSuccess: async (node) => {
      queryClient.setQueryData(nodeKeys.detail(nodeId), node);
      // O título aparece no breadcrumb de todos os descendentes.
      await Promise.all([
        invalidateNodeLists(queryClient, [node.parentId]),
        queryClient.invalidateQueries({ queryKey: nodeKeys.paths() }),
        invalidateNodeBundles(queryClient),
      ]);
    },
  });
}
