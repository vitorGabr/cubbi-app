import type { Inventory, UpdateInventoryInput } from '@/features/inventories/types/inventory.types';
import { apiClient } from '@/shared/services/api-client';

export async function updateInventory(
  inventoryId: string,
  input: UpdateInventoryInput,
): Promise<Inventory> {
  const response = await apiClient.patch<Inventory>(`/inventories/${inventoryId}`, input);
  return response.data;
}
