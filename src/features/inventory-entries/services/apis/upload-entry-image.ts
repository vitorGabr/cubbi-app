import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { resolveEntryImageMimeType } from '@/features/inventory-entries/services/entry-image-file';
import { optimizeEntryImage } from '@/features/inventory-entries/services/entry-image-optimizer';
import type {
  EntryImage,
  EntryImageMimeType,
  EntryImageUpload,
  LocalEntryImage,
} from '@/features/inventory-entries/types/inventory-entry.types';
import { apiClient } from '@/shared/services/api-client';
import { ApiRequestError } from '@/shared/services/api-error';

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
