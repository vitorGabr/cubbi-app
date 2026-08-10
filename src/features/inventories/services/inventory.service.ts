import { apiClient } from '@/shared/services/api-client';
import type {
  CreateInventoryInput,
  Inventory,
  UpdateInventoryInput,
} from '@/features/inventories/types/inventory.types';

export async function getInventories(): Promise<Inventory[]> {
  const response = await apiClient.get<Inventory[]>('/inventories');
  return response.data;
}

export async function getInventory(inventoryId: string): Promise<Inventory> {
  const response = await apiClient.get<Inventory>(`/inventories/${inventoryId}`);
  return response.data;
}

export async function createInventory(input: CreateInventoryInput): Promise<Inventory> {
  const response = await apiClient.post<Inventory>('/inventories', input);
  return response.data;
}

export async function updateInventory(
  inventoryId: string,
  input: UpdateInventoryInput,
): Promise<Inventory> {
  const response = await apiClient.patch<Inventory>(`/inventories/${inventoryId}`, input);
  return response.data;
}

export async function deleteInventory(inventoryId: string): Promise<void> {
  await apiClient.delete(`/inventories/${inventoryId}`);
}
