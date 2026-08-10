import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryEntryKeys } from '@/features/inventory-entries/hooks/inventory-entry.keys';
import { moveInventoryEntry } from '@/features/inventory-entries/services/inventory-entry.service';

export function useMoveInventoryEntryMutation(
  inventoryId: string,
  entryId: string,
  oldParentId: string | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newParentId: string | null) =>
      moveInventoryEntry(inventoryId, entryId, newParentId),
    onSuccess: async (entry) => {
      queryClient.setQueryData(inventoryEntryKeys.detail(inventoryId, entryId), entry);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.children(inventoryId, oldParentId),
        }),
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.children(inventoryId, entry.parentId),
        }),
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.paths(inventoryId),
        }),
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.searches(inventoryId),
        }),
      ]);
    },
  });
}
