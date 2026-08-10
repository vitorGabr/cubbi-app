import {
  entryImageMimeTypes,
  type EntryImageMimeType,
} from '@/features/inventory-entries/types/inventory-entry.types';
import { ApiRequestError } from '@/shared/services/api-error';

const mimeTypeByExtension: Readonly<Record<string, EntryImageMimeType>> = {
  avif: 'image/avif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function resolveEntryImageMimeType(
  declaredMimeType: string | undefined,
  uri: string,
): EntryImageMimeType {
  const normalizedMimeType = declaredMimeType?.trim().toLowerCase();
  const supported = entryImageMimeTypes.find((value) => value === normalizedMimeType);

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
    code: 'invalid-entry-image',
    message: 'Use uma imagem AVIF, JPEG, PNG ou WebP.',
  });
}
