import { apiClient } from '@/shared/services/api-client';

export async function deleteEntryImage(
  inventoryId: string,
  entryId: string,
  imageId: string,
): Promise<void> {
  await apiClient.delete(`/inventories/${inventoryId}/entries/${entryId}/images/${imageId}`);
}
