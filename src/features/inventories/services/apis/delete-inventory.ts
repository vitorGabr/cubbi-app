import { apiClient } from '@/shared/services/api-client';

export async function deleteInventory(inventoryId: string): Promise<void> {
  await apiClient.delete(`/inventories/${inventoryId}`);
}
