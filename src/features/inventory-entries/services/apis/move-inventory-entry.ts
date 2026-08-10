import type { InventoryEntry } from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function moveInventoryEntry(
  inventoryId: string,
  entryId: string,
  parentId: string | null,
): Promise<InventoryEntry> {
  const response = await apiClient.post<InventoryEntry>(
    `/inventories/${inventoryId}/entries/${entryId}/move`,
    { parentId },
  );
  return response.data;
}
