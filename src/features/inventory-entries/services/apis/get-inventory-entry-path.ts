import type { InventoryEntryPathItem } from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function getInventoryEntryPath(
  inventoryId: string,
  entryId: string,
): Promise<InventoryEntryPathItem[]> {
  const response = await apiClient.get<InventoryEntryPathItem[]>(
    `/inventories/${inventoryId}/entries/${entryId}/path`,
  );
  return response.data;
}
