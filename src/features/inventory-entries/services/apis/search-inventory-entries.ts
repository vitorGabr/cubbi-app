import type { InventoryEntrySearchResult } from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function searchInventoryEntries(
  inventoryId: string,
  query: string,
  options: { limit?: number; offset?: number } = {},
): Promise<InventoryEntrySearchResult> {
  const response = await apiClient.get<InventoryEntrySearchResult>(
    `/inventories/${inventoryId}/entries/search`,
    { params: { q: query, ...options } },
  );
  return response.data;
}
