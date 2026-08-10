import type { InventoryEntryListItem } from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function getInventoryEntries(
  inventoryId: string,
  parentId: string | null,
  options: { recursive?: boolean } = {},
): Promise<InventoryEntryListItem[]> {
  const response = await apiClient.get<InventoryEntryListItem[]>(
    `/inventories/${inventoryId}/entries`,
    {
      params: {
        ...(parentId ? { 'parent-id': parentId } : {}),
        ...(options.recursive ? { recursive: true } : {}),
      },
    },
  );
  return response.data;
}
