import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryKeys } from '@/features/inventories/hooks/inventory.keys';
import { updateInventory } from '@/features/inventories/services/inventory.service';
import type { UpdateInventoryInput } from '@/features/inventories/types/inventory.types';

export function useUpdateInventoryMutation(inventoryId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateInventoryInput) => updateInventory(inventoryId, input),
    onSuccess: (inventory) => {
      queryClient.setQueryData(inventoryKeys.detail(inventory.id), inventory);
      return queryClient.invalidateQueries({ queryKey: inventoryKeys.lists() });
    },
  });
}
