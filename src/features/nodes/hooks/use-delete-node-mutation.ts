import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists, invalidateParentNode } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { deleteNode } from '@/features/nodes/services/apis';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import { haptics } from '@/shared/lib/haptics';

function settleDeletedNode(
  queryClient: QueryClient,
  nodeId: string,
  parentId: string | null,
): Promise<unknown> {
  queryClient.removeQueries({ queryKey: nodeKeys.detail(nodeId) });

  return Promise.all([
    invalidateNodeLists(queryClient, [parentId]),
    invalidateParentNode(queryClient, parentId),
    queryClient.invalidateQueries({ queryKey: reminderKeys.upcoming() }),
    queryClient.invalidateQueries({ queryKey: subscriptionKeys.current() }),
  ]);
}

export function useDeleteNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (node: { id: string; parentId: string | null }) => deleteNode(node.id),
    onSuccess: (_, node) => {
      haptics.success();
      return settleDeletedNode(queryClient, node.id, node.parentId);
    },
    onError: haptics.error,
  });
}
