import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { optimizeNodeImage } from '@/features/nodes/services/node-image-optimizer';
import type {
  LocalNodeImage,
  NodeImage,
  NodeImageMimeType,
  NodeImageUpload,
} from '@/features/nodes/types/node.types';
import { t } from '@/shared/i18n/translate';
import { apiClient } from '@/shared/services/api-client';
import { ApiRequestError } from '@/shared/services/api-error';

/** A API coloca a foto no fim da ordem do item; a ordem final é gravada à parte. */
export async function uploadNodeImage(
  nodeId: string,
  localImage: LocalNodeImage,
): Promise<NodeImage> {
  const optimizedUri = await optimizeNodeImage(localImage.uri);
  const mimeType: NodeImageMimeType = 'image/jpeg';

  const file = new File(optimizedUri);

  if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
    throw new ApiRequestError({
      statusCode: 0,
      code: 'invalid-node-image',
      message: t('nodes:photos.imageTooLarge'),
    });
  }

  const uploadResponse = await apiClient.post<NodeImageUpload>(`/nodes/${nodeId}/images/uploads`, {
    mimeType,
    sizeBytes: file.size,
  });
  const upload = uploadResponse.data;

  const putResponse = await fetch(upload.uploadUrl, {
    method: 'PUT',
    headers: upload.headers,
    body: file as unknown as BodyInit,
  });

  if (!putResponse.ok) {
    throw new ApiRequestError({
      statusCode: putResponse.status,
      code: 'node-image-upload-incomplete',
      message: t('nodes:photos.uploadIncomplete'),
    });
  }

  const completeResponse = await apiClient.post<NodeImage>(
    `/nodes/${nodeId}/images/${upload.imageId}/complete`,
    {},
  );
  return completeResponse.data;
}
