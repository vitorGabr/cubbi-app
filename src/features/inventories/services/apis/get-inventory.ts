import type { Inventory } from '@/features/inventories/types/inventory.types';
import { apiClient } from '@/shared/services/api-client';

export async function getInventory(inventoryId: string): Promise<Inventory> {
  const response = await apiClient.get<Inventory>(`/inventories/${inventoryId}`);
  return response.data;
}
