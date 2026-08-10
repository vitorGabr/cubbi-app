import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createInventory } from '@/features/inventories/services/apis';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';

export function useCreateInventoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createInventory,
    onSuccess: (inventory) => {
      queryClient.setQueryData(nodeKeys.detail(inventory.id), inventory);
      return queryClient.invalidateQueries({ queryKey: nodeKeys.roots() });
    },
  });
}
