import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';
import { deleteNodeImage, uploadNodeImage } from '@/features/nodes/services/apis';
import { settleNodePhotoImages } from '@/features/nodes/services/node-photo-edit';
import type { LocalNodeImage, NodeDetails, NodeImage } from '@/features/nodes/types/node.types';

export function invalidateImagesAndList(
  queryClient: QueryClient,
  nodeId: string,
  parentId: string | null,
): Promise<void[]> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: nodeKeys.images(nodeId) }),

    queryClient.invalidateQueries({ queryKey: nodeKeys.bundle(nodeId) }),
    queryClient.invalidateQueries({ queryKey: nodeListKey(parentId) }),

    queryClient.invalidateQueries({ queryKey: nodeKeys.recents() }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.searches() }),
  ]);
}

function settleImageQueries(
  queryClient: QueryClient,
  nodeId: string,
  uploadedImage: NodeImage | undefined,
  removedImageIds: string[],
): void {
  queryClient.setQueryData<NodeImage[]>(nodeKeys.images(nodeId), (images) =>
    images ? settleNodePhotoImages(images, uploadedImage, removedImageIds) : images,
  );
  queryClient.setQueryData<NodeDetails>(nodeKeys.bundle(nodeId), (details) =>
    details
      ? {
          ...details,
          images: settleNodePhotoImages(details.images, uploadedImage, removedImageIds),
        }
      : details,
  );
}

type UploadNodeImageVariables = {
  nodeId: string;
  parentId: string | null;
  image: LocalNodeImage;
};

export function useUploadNodeImageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ nodeId, image }: UploadNodeImageVariables) => uploadNodeImage(nodeId, image),
    onSuccess: (image, variables) => {
      settleImageQueries(queryClient, variables.nodeId, image, []);
      return invalidateImagesAndList(queryClient, variables.nodeId, variables.parentId);
    },
  });
}

export function useDeleteNodeImageMutation(nodeId: string, parentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (imageId: string) => deleteNodeImage(nodeId, imageId),
    onSuccess: (_, imageId) => {
      settleImageQueries(queryClient, nodeId, undefined, [imageId]);
      return invalidateImagesAndList(queryClient, nodeId, parentId);
    },
  });
}

type SaveNodePhotoVariables = {
  nodeId: string;
  parentId: string | null;
  upload: LocalNodeImage | undefined;
  removeImageIds: string[];
};

type SaveNodePhotoResult = {
  uploadedImage: NodeImage | undefined;
  removedImageIds: string[];
};

export function useSaveNodePhotoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      nodeId,
      upload,
      removeImageIds,
    }: SaveNodePhotoVariables): Promise<SaveNodePhotoResult> => {
      // Apaga antes de enviar: no plano gratuito só cabe uma foto por item.
      await Promise.all(removeImageIds.map((imageId) => deleteNodeImage(nodeId, imageId)));
      const uploadedImage = upload ? await uploadNodeImage(nodeId, upload, 0) : undefined;

      return { uploadedImage, removedImageIds: removeImageIds };
    },
    onSuccess: (result, variables) => {
      settleImageQueries(
        queryClient,
        variables.nodeId,
        result.uploadedImage,
        result.removedImageIds,
      );
      return invalidateImagesAndList(queryClient, variables.nodeId, variables.parentId);
    },

    onError: (_, variables) =>
      invalidateImagesAndList(queryClient, variables.nodeId, variables.parentId),
  });
}
