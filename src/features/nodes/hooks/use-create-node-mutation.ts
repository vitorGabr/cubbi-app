import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { createNode } from '@/features/nodes/services/apis';
import type { CreateNodeInput } from '@/features/nodes/types/node.types';

export function useCreateNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateNodeInput) => createNode(input),
    onSuccess: async (node) => {
      queryClient.setQueryData(nodeKeys.detail(node.id), node);
      // O pai ganhou um filho, então `childrenCount` dele também mudou.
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
