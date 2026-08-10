import { apiClient } from '@/shared/services/api-client';

export async function deleteInventoryEntry(inventoryId: string, entryId: string): Promise<void> {
  await apiClient.delete(`/inventories/${inventoryId}/entries/${entryId}`);
}
