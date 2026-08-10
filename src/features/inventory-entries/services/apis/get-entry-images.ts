import type { EntryImage } from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';

export async function getEntryImages(inventoryId: string, entryId: string): Promise<EntryImage[]> {
  const response = await apiClient.get<EntryImage[]>(
    `/inventories/${inventoryId}/entries/${entryId}/images`,
  );
  return response.data;
}
