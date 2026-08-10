import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryKeys } from '@/features/inventories/hooks/inventory.keys';
import { deleteInventory } from '@/features/inventories/services/inventory.service';

export function useDeleteInventoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteInventory,
    onSuccess: (_, inventoryId) => {
      queryClient.removeQueries({ queryKey: inventoryKeys.detail(inventoryId) });
      return queryClient.invalidateQueries({ queryKey: inventoryKeys.lists() });
    },
  });
}
