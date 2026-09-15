import type { DraftPhoto } from '@/features/nodes/services/photo-draft';
import type { LocalNodeImage, NodeImage } from '@/features/nodes/types/node.types';
import { normalizeApiError } from '@/shared/services/api-error';

export type PhotoCommitApi = {
  deleteImage: (imageId: string) => Promise<void>;
  uploadImage: (file: LocalNodeImage) => Promise<NodeImage>;
  reorderImages: (imageIds: string[]) => Promise<NodeImage[]>;
};

export type PhotoCommitFailure = {
  key: string | null;
  error: unknown;
};

export type PhotoCommitResult = {
  photos: DraftPhoto[];
  /** Fotos que ficaram no servidor, na ordem do rascunho; é a base da próxima tentativa. */
  savedImages: NodeImage[];
  failures: PhotoCommitFailure[];
};

export type PhotoCommitProgress = {
  done: number;
  total: number;
};

type ProgressListener = (progress: PhotoCommitProgress) => void;

const uploadConcurrency = 3;

/**
 * Leva o rascunho para o servidor: apaga as fotos removidas, envia as novas e grava a ordem.
 * Fotos novas que falharem continuam no rascunho como novas, para tentar de novo sem duplicar.
 */
export async function commitPhotos({
  savedImages,
  photos,
  api,
  onProgress,
}: {
  savedImages: NodeImage[];
  photos: DraftPhoto[];
  api: PhotoCommitApi;
  onProgress?: ProgressListener;
}): Promise<PhotoCommitResult> {
  const deleteFailures = await deleteRemovedImages(savedImages, photos, api);

  if (deleteFailures.length > 0) {
    return { photos, savedImages, failures: deleteFailures };
  }

  const uploaded = await uploadNewPhotos(photos, api, onProgress);
  const orderFailures = needsNewOrder(savedImages, photos, uploaded.photos)
    ? await saveOrder(savedIds(uploaded.photos), api)
    : [];

  return {
    photos: uploaded.photos,
    savedImages: savedImagesOf(uploaded.photos),
    failures: [...uploaded.failures, ...orderFailures],
  };
}

async function deleteRemovedImages(
  savedImages: NodeImage[],
  photos: DraftPhoto[],
  api: PhotoCommitApi,
): Promise<PhotoCommitFailure[]> {
  const keptIds = savedIds(photos);
  const failures: PhotoCommitFailure[] = [];
  const removedImages = savedImages.filter((image) => !keptIds.includes(image.id));

  await Promise.all(
    removedImages.map((image) =>
      api.deleteImage(image.id).catch((error: unknown) => {
        if (normalizeApiError(error).code !== 'node-image-not-found') {
          failures.push({ key: image.id, error });
        }
      }),
    ),
  );

  return failures;
}

async function uploadNewPhotos(
  photos: DraftPhoto[],
  api: PhotoCommitApi,
  onProgress: ProgressListener | undefined,
): Promise<Pick<PhotoCommitResult, 'photos' | 'failures'>> {
  const uploads = new Map<string, NodeImage>();
  const failures: PhotoCommitFailure[] = [];
  const newPhotos = photos.flatMap((photo) => (photo.source === 'new' ? [photo] : []));

  await runWithConcurrency(newPhotos, uploadConcurrency, async (photo) => {
    try {
      uploads.set(photo.key, await api.uploadImage(photo.file));
    } catch (error) {
      failures.push({ key: photo.key, error });
    }
    onProgress?.({ done: uploads.size + failures.length, total: newPhotos.length });
  });

  return {
    photos: photos.map((photo): DraftPhoto => {
      const image = uploads.get(photo.key);

      return image ? { key: photo.key, source: 'saved', image } : photo;
    }),
    failures,
  };
}

function needsNewOrder(
  savedImages: NodeImage[],
  before: DraftPhoto[],
  after: DraftPhoto[],
): boolean {
  const keptIds = savedIds(before);
  const finalIds = savedIds(after);
  const previousOrder = savedImages.map((image) => image.id).filter((id) => keptIds.includes(id));
  const uploadedAny = finalIds.length > keptIds.length;
  const orderChanged = keptIds.some((id, index) => previousOrder[index] !== id);

  return finalIds.length > 1 && (uploadedAny || orderChanged);
}

async function saveOrder(imageIds: string[], api: PhotoCommitApi): Promise<PhotoCommitFailure[]> {
  try {
    await api.reorderImages(imageIds);
    return [];
  } catch (error) {
    return [{ key: null, error }];
  }
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  work: (item: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      if (item !== undefined) {
        await work(item);
      }
    }
  });

  await Promise.all(workers);
}

function savedImagesOf(photos: DraftPhoto[]): NodeImage[] {
  return photos
    .flatMap((photo) => (photo.source === 'saved' ? [photo.image] : []))
    .map((image, position) => ({ ...image, position }));
}

function savedIds(photos: DraftPhoto[]): string[] {
  return photos.flatMap((photo) => (photo.source === 'saved' ? [photo.image.id] : []));
}
