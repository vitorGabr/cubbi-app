import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { createNode } from '@/features/nodes/services/apis';

export function useCreateNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createNode,
    onSuccess: async (node) => {
      queryClient.setQueryData(nodeKeys.detail(node.id), node);

      await Promise.all([
        invalidateNodeLists(queryClient, [node.parentId]),
        queryClient.invalidateQueries({
          queryKey: nodeKeys.detail(node.parentId ?? ''),
          exact: true,
        }),
      ]);
    },
  });
}
