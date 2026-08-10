import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { purgeNode, restoreNode } from '@/features/nodes/services/apis';

export function useRestoreNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (nodeId: string) => restoreNode(nodeId),
    onSuccess: async (node) => {
      queryClient.setQueryData(nodeKeys.detail(node.id), node);
      await Promise.all([
        invalidateNodeLists(queryClient, [node.parentId]),
        queryClient.invalidateQueries({ queryKey: nodeKeys.trash() }),
      ]);
    },
  });
}

export function usePurgeNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (nodeId: string) => purgeNode(nodeId),
    onSuccess: (_, nodeId) => {
      queryClient.removeQueries({ queryKey: nodeKeys.detail(nodeId) });
      return queryClient.invalidateQueries({ queryKey: nodeKeys.trash() });
    },
  });
}
