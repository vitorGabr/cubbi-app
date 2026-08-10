import type { InventoryEntry } from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function getInventoryEntry(
  inventoryId: string,
  entryId: string,
): Promise<InventoryEntry> {
  const response = await apiClient.get<InventoryEntry>(
    `/inventories/${inventoryId}/entries/${entryId}`,
  );
  return response.data;
}
