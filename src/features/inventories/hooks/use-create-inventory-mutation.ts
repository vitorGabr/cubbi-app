import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryKeys } from '@/features/inventories/hooks/inventory.keys';
import { createInventory } from '@/features/inventories/services/inventory.service';

export function useCreateInventoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createInventory,
    onSuccess: (inventory) => {
      queryClient.setQueryData(inventoryKeys.detail(inventory.id), inventory);
      return queryClient.invalidateQueries({ queryKey: inventoryKeys.lists() });
    },
  });
}
