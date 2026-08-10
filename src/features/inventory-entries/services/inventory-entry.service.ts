import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { resolveEntryImageMimeType } from '@/features/inventory-entries/services/entry-image-file';
import { optimizeEntryImage } from '@/features/inventory-entries/services/entry-image-optimizer';
import type {
  CreateInventoryEntryInput,
  EntryImage,
  EntryImageMimeType,
  EntryImageUpload,
  InventoryEntry,
  InventoryEntryListItem,
  InventoryEntryPathItem,
  InventoryEntrySearchResult,
  LocalEntryImage,
  UpdateInventoryEntryInput,
} from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';
import { ApiRequestError } from '@/shared/services/api-error';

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

export async function getInventoryEntry(
  inventoryId: string,
  entryId: string,
): Promise<InventoryEntry> {
  const response = await apiClient.get<InventoryEntry>(
    `/inventories/${inventoryId}/entries/${entryId}`,
  );
  return response.data;
}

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

export async function updateInventoryEntry(
  inventoryId: string,
  entryId: string,
  input: UpdateInventoryEntryInput,
): Promise<InventoryEntry> {
  const response = await apiClient.patch<InventoryEntry>(
    `/inventories/${inventoryId}/entries/${entryId}`,
    input,
  );
  return response.data;
}

export async function deleteInventoryEntry(inventoryId: string, entryId: string): Promise<void> {
  await apiClient.delete(`/inventories/${inventoryId}/entries/${entryId}`);
}

export async function moveInventoryEntry(
  inventoryId: string,
  entryId: string,
  parentId: string | null,
): Promise<InventoryEntry> {
  const response = await apiClient.post<InventoryEntry>(
    `/inventories/${inventoryId}/entries/${entryId}/move`,
    { parentId },
  );
  return response.data;
}

export async function getInventoryEntryPath(
  inventoryId: string,
  entryId: string,
): Promise<InventoryEntryPathItem[]> {
  const response = await apiClient.get<InventoryEntryPathItem[]>(
    `/inventories/${inventoryId}/entries/${entryId}/path`,
  );
  return response.data;
}

export async function getEntryImages(inventoryId: string, entryId: string): Promise<EntryImage[]> {
  const response = await apiClient.get<EntryImage[]>(
    `/inventories/${inventoryId}/entries/${entryId}/images`,
  );
  return response.data;
}

export async function uploadEntryImage(
  inventoryId: string,
  entryId: string,
  localImage: LocalEntryImage,
  position = 0,
): Promise<EntryImage> {
  resolveEntryImageMimeType(localImage.mimeType, localImage.uri);

  const optimizedUri = await optimizeEntryImage(localImage.uri);
  const mimeType: EntryImageMimeType = 'image/jpeg';

  const file = new File(optimizedUri);

  if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
    throw new ApiRequestError({
      statusCode: 0,
      code: 'invalid-entry-image',
      message: 'A imagem deve ter no máximo 10 MB.',
    });
  }

  const uploadResponse = await apiClient.post<EntryImageUpload>(
    `/inventories/${inventoryId}/entries/${entryId}/images/uploads`,
    { mimeType, sizeBytes: file.size },
  );
  const upload = uploadResponse.data;

  const putResponse = await fetch(upload.uploadUrl, {
    method: 'PUT',
    headers: upload.headers,
    body: file as unknown as BodyInit,
  });

  if (!putResponse.ok) {
    throw new ApiRequestError({
      statusCode: putResponse.status,
      code: 'entry-image-upload-incomplete',
      message: 'A foto não terminou de enviar. Tente novamente.',
    });
  }

  const completeResponse = await apiClient.post<EntryImage>(
    `/inventories/${inventoryId}/entries/${entryId}/images/${upload.imageId}/complete`,
    { position },
  );
  return completeResponse.data;
}

export async function deleteEntryImage(
  inventoryId: string,
  entryId: string,
  imageId: string,
): Promise<void> {
  await apiClient.delete(`/inventories/${inventoryId}/entries/${entryId}/images/${imageId}`);
}
