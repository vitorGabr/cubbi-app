import type {
  CreateInventoryEntryInput,
  InventoryEntry,
} from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function createInventoryEntry(
  inventoryId: string,
  input: CreateInventoryEntryInput,
): Promise<InventoryEntry> {
  const response = await apiClient.post<InventoryEntry>(
    `/inventories/${inventoryId}/entries`,
    input,
  );
  return response.data;
}
