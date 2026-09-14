import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { resolveNodeImageMimeType } from '@/features/nodes/services/node-image-file';
import { optimizeNodeImage } from '@/features/nodes/services/node-image-optimizer';
import type {
  LocalNodeImage,
  NodeImage,
  NodeImageMimeType,
  NodeImageUpload,
} from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';
import { ApiRequestError } from '@/shared/services/api-error';

/** Sem `position`, a API coloca a foto no fim da ordem do item. */
export async function uploadNodeImage(
  nodeId: string,
  localImage: LocalNodeImage,
  position?: number,
): Promise<NodeImage> {
  resolveNodeImageMimeType(localImage.mimeType, localImage.uri);

  const optimizedUri = await optimizeNodeImage(localImage.uri);
  const mimeType: NodeImageMimeType = 'image/jpeg';

  const file = new File(optimizedUri);

  if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
    throw new ApiRequestError({
      statusCode: 0,
      code: 'invalid-node-image',
      message: 'A imagem deve ter no máximo 10 MB.',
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
      message: 'A foto não terminou de enviar. Tente novamente.',
    });
  }

  const completeResponse = await apiClient.post<NodeImage>(
    `/nodes/${nodeId}/images/${upload.imageId}/complete`,
    position === undefined ? {} : { position },
  );
  return completeResponse.data;
}
