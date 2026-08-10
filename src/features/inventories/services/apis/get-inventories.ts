import type { Inventory } from '@/features/inventories/types/inventory.types';
import { apiClient } from '@/shared/services/api-client';

export async function getInventories(): Promise<Inventory[]> {
  const response = await apiClient.get<Inventory[]>('/inventories');
  return response.data;
}
