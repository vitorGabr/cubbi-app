import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryEntryKeys } from '@/features/inventory-entries/hooks/inventory-entry.keys';
import { deleteInventoryEntry } from '@/features/inventory-entries/services/inventory-entry.service';

export function useDeleteInventoryEntryMutation(
  inventoryId: string,
  entryId: string,
  parentId: string | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteInventoryEntry(inventoryId, entryId),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: inventoryEntryKeys.detail(inventoryId, entryId) });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.children(inventoryId, parentId),
        }),
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.searches(inventoryId),
        }),
      ]);
    },
  });
}
