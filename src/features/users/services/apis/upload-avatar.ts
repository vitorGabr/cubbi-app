import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { optimizeAvatarImage } from '@/features/users/services/avatar-optimizer';
import {
  maxAvatarSizeBytes,
  type AvatarMimeType,
  type AvatarUpload,
  type LocalAvatarImage,
  type User,
} from '@/features/users/types/user.types';
import { apiClient } from '@/shared/services/api-client';
import { ApiRequestError } from '@/shared/services/api-error';

/**
 * Upload em três etapas, igual ao das fotos de entry: a API devolve uma URL
 * temporária, o arquivo vai direto para o storage e só então confirmamos.
 */
export async function uploadAvatar(localImage: LocalAvatarImage): Promise<User> {
  const optimizedUri = await optimizeAvatarImage(localImage.uri);
  const mimeType: AvatarMimeType = 'image/jpeg';

  const file = new File(optimizedUri);

  if (file.size <= 0 || file.size > maxAvatarSizeBytes) {
    throw new ApiRequestError({
      statusCode: 0,
      code: 'invalid-avatar',
      message: 'A foto do perfil deve ter no máximo 2 MB.',
    });
  }

  const uploadResponse = await apiClient.post<AvatarUpload>('/me/avatar/uploads', {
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
      code: 'avatar-upload-incomplete',
      message: 'A foto do perfil não terminou de enviar. Tente novamente.',
    });
  }

  const completeResponse = await apiClient.post<User>(`/me/avatar/${upload.imageId}/complete`);
  return completeResponse.data;
}
