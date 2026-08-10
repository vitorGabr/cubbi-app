import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryEntryKeys } from '@/features/inventory-entries/hooks/inventory-entry.keys';
import { updateInventoryEntry } from '@/features/inventory-entries/services/inventory-entry.service';
import type { UpdateInventoryEntryInput } from '@/features/inventory-entries/types/inventory-entry.types';

export function useUpdateInventoryEntryMutation(
  inventoryId: string,
  entryId: string,
  parentId: string | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateInventoryEntryInput) =>
      updateInventoryEntry(inventoryId, entryId, input),
    onSuccess: async (entry) => {
      queryClient.setQueryData(inventoryEntryKeys.detail(inventoryId, entryId), entry);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.children(inventoryId, parentId),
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
