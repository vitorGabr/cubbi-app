import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { invalidateImagesAndList } from '@/features/nodes/hooks/use-node-image-mutations';
import {
  deleteNodeImage,
  reorderNodeImages,
  uploadNodeImage,
} from '@/features/nodes/services/apis';
import {
  commitPhotos,
  type PhotoCommitProgress,
  type PhotoCommitResult,
} from '@/features/nodes/services/photo-commit';
import type { DraftPhoto } from '@/features/nodes/services/photo-draft';
import type { NodeDetails, NodeImage } from '@/features/nodes/types/node.types';
import { normalizeApiError } from '@/shared/services/api-error';

export type CommitPhotosInput = {
  nodeId: string;
  parentId: string | null;
  savedImages: NodeImage[];
  photos: DraftPhoto[];
};

export function useCommitPhotos() {
  const { t } = useTranslation(['nodes', 'common']);
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<PhotoCommitProgress | null>(null);

  const mutation = useMutation({
    mutationFn: ({ nodeId, savedImages, photos }: CommitPhotosInput) =>
      commitPhotos({
        savedImages,
        photos,
        api: {
          deleteImage: (imageId) => deleteNodeImage(nodeId, imageId),
          uploadImage: (file) => uploadNodeImage(nodeId, file),
          reorderImages: (imageIds) => reorderNodeImages(nodeId, imageIds),
        },
        onProgress: setProgress,
      }),
    onSuccess: (result, { nodeId }) => {
      queryClient.setQueryData<NodeImage[]>(nodeKeys.images(nodeId), result.savedImages);
      queryClient.setQueryData<NodeDetails>(nodeKeys.bundle(nodeId), (details) =>
        details ? { ...details, images: result.savedImages } : details,
      );
    },
    onSettled: (_result, _error, { nodeId, parentId }) => {
      setProgress(null);
      return invalidateImagesAndList(queryClient, nodeId, parentId);
    },
  });

  return {
    commit: mutation.mutateAsync,
    isPending: mutation.isPending,
    label: commitLabel(progress, t),
  };
}

export function hitPhotoLimit(result: PhotoCommitResult): boolean {
  return result.failures.some(
    ({ error }) => normalizeApiError(error).code === 'plan-limit-exceeded',
  );
}

function commitLabel(
  progress: PhotoCommitProgress | null,
  t: TFunction<['nodes', 'common']>,
): string {
  if (progress === null || progress.total === 0) {
    return t('nodes:photos.saving');
  }

  return t('nodes:photos.uploading', {
    current: Math.min(progress.done + 1, progress.total),
    total: progress.total,
  });
}
