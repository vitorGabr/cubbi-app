import type {
  InventoryEntry,
  UpdateInventoryEntryInput,
} from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function updateInventoryEntry(
  inventoryId: string,
  entryId: string,
  input: UpdateInventoryEntryInput,
): Promise<InventoryEntry> {
  const response = await apiClient.patch<InventoryEntry>(
    `/inventories/${inventoryId}/entries/${entryId}`,
    input,
  );
  return response.data;
}
