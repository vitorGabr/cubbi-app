import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { optimizeNodeImage } from '@/features/nodes/services/node-image-optimizer';
import type { Node } from '@/features/nodes/types/node.types';
import type {
  PhotoItem,
  PhotoItemToSave,
  PhotoScanUpload,
  PhotoSuggestions,
} from '@/features/photo-catalog/types/photo-catalog.types';
import { t } from '@/shared/i18n/translate';
import { apiClient } from '@/shared/services/api-client';
import { ApiRequestError } from '@/shared/services/api-error';

const scanMaxDimension = 1024;
const suggestionsTimeoutMs = 60_000;

export async function suggestPhotoItems(placeId: string, photoUri: string): Promise<PhotoItem[]> {
  const scanId = await uploadPhotoScan(placeId, photoUri);
  const response = await apiClient.post<PhotoSuggestions>(
    `/nodes/${placeId}/photo-scans/${scanId}/suggestions`,
    undefined,
    { timeout: suggestionsTimeoutMs },
  );

  return response.data.items;
}

export async function savePhotoItems(placeId: string, items: PhotoItemToSave[]): Promise<Node[]> {
  const response = await apiClient.post<Node[]>(`/nodes/${placeId}/photo-items`, { items });
  return response.data;
}

async function uploadPhotoScan(placeId: string, photoUri: string): Promise<string> {
  const file = new File(await optimizeNodeImage(photoUri, scanMaxDimension));
  const { data: scan } = await apiClient.post<PhotoScanUpload>(`/nodes/${placeId}/photo-scans`, {
    mimeType: 'image/jpeg',
  });

  const uploadResponse = await fetch(scan.uploadUrl, {
    method: 'PUT',
    headers: scan.headers,
    body: file as unknown as BodyInit,
  });

  if (!uploadResponse.ok) {
    throw new ApiRequestError({
      statusCode: uploadResponse.status,
      code: 'photo-scan-incomplete',
      message: t('errors:codes.photo-scan-incomplete'),
    });
  }

  return scan.scanId;
}
