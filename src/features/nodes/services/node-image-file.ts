import { nodeImageMimeTypes, type NodeImageMimeType } from '@/features/nodes/types/node.types';
import { ApiRequestError } from '@/shared/services/api-error';

const mimeTypeByExtension: Readonly<Record<string, NodeImageMimeType>> = {
  avif: 'image/avif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function resolveNodeImageMimeType(
  declaredMimeType: string | undefined,
  uri: string,
): NodeImageMimeType {
  const normalizedMimeType = declaredMimeType?.trim().toLowerCase();
  const supported = nodeImageMimeTypes.find((value) => value === normalizedMimeType);

  if (supported) {
    return supported;
  }

  if (normalizedMimeType === 'image/jpg') {
    return 'image/jpeg';
  }

  const path = uri.split(/[?#]/, 1)[0]?.toLowerCase() ?? '';
  const extension = path.match(/\.([a-z0-9]+)$/)?.[1];
  const inferred = extension ? mimeTypeByExtension[extension] : undefined;

  if (inferred) {
    return inferred;
  }

  throw new ApiRequestError({
    statusCode: 0,
    code: 'invalid-node-image',
    message: 'Use uma imagem AVIF, JPEG, PNG ou WebP.',
  });
}
