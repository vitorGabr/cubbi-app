import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryEntryKeys } from '@/features/inventory-entries/hooks/inventory-entry.keys';
import { createInventoryEntry } from '@/features/inventory-entries/services/inventory-entry.service';
import type { CreateInventoryEntryInput } from '@/features/inventory-entries/types/inventory-entry.types';

export function useCreateInventoryEntryMutation(inventoryId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateInventoryEntryInput) => createInventoryEntry(inventoryId, input),
    onSuccess: async (entry) => {
      queryClient.setQueryData(inventoryEntryKeys.detail(inventoryId, entry.id), entry);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.children(inventoryId, entry.parentId),
        }),
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.searches(inventoryId),
        }),
      ]);
    },
  });
}
