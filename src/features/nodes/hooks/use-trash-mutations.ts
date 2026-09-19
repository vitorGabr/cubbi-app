import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists, invalidateParentNode } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { purgeNode, restoreNode } from '@/features/nodes/services/apis';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';

export function useRestoreNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (nodeId: string) => restoreNode(nodeId),
    onSuccess: async (node) => {
      queryClient.setQueryData(nodeKeys.detail(node.id), node);
      await Promise.all([
        invalidateNodeLists(queryClient, [node.parentId]),
        queryClient.invalidateQueries({ queryKey: nodeKeys.trash() }),
        queryClient.invalidateQueries({ queryKey: nodeKeys.paths() }),
        invalidateParentNode(queryClient, node.parentId),
        queryClient.invalidateQueries({ queryKey: reminderKeys.upcoming() }),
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
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: nodeKeys.trash() }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.upcoming() }),
      ]);
    },
  });
}
