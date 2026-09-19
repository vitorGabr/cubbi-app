import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists, invalidateParentNode } from '@/features/nodes/hooks/invalidate-nodes';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { trashNode } from '@/features/nodes/services/apis';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';

function settleTrashedNode(
  queryClient: QueryClient,
  nodeId: string,
  parentId: string | null,
): Promise<unknown> {
  queryClient.removeQueries({ queryKey: nodeKeys.detail(nodeId) });

  return Promise.all([
    invalidateNodeLists(queryClient, [parentId]),
    queryClient.invalidateQueries({ queryKey: nodeKeys.trash() }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.paths() }),
    invalidateParentNode(queryClient, parentId),
    queryClient.invalidateQueries({ queryKey: reminderKeys.upcoming() }),
  ]);
}

export function useTrashNodeMutation(nodeId: string, parentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => trashNode(nodeId),
    onSuccess: () => settleTrashedNode(queryClient, nodeId, parentId),
  });
}

export function useTrashNodeItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (node: { id: string; parentId: string | null }) => trashNode(node.id),
    onSuccess: (_, node) => settleTrashedNode(queryClient, node.id, node.parentId),
  });
}
