import type { CreateInventoryInput, Inventory } from '@/features/inventories/types/inventory.types';
import { apiClient } from '@/shared/services/api-client';

export async function createInventory(input: CreateInventoryInput): Promise<Inventory> {
  const response = await apiClient.post<Inventory>('/inventories', input);
  return response.data;
}
