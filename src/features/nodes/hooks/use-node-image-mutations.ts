import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';
import { deleteNodeImage, uploadNodeImage } from '@/features/nodes/services/apis';
import { settleNodePhotoImages } from '@/features/nodes/services/node-photo-edit';
import type { LocalNodeImage, NodeDetails, NodeImage } from '@/features/nodes/types/node.types';

/**
 * As listagens carregam `thumbnailUrl`, então mexer nas fotos também derruba a
 * lista onde o node aparece.
 */
function invalidateImagesAndList(
  queryClient: QueryClient,
  nodeId: string,
  parentId: string | null,
): Promise<void[]> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: nodeKeys.images(nodeId) }),
    // A tela de detalhe lê as fotos do payload agregado, não desta chave.
    queryClient.invalidateQueries({ queryKey: nodeKeys.bundle(nodeId) }),
    queryClient.invalidateQueries({ queryKey: nodeListKey(parentId) }),
    // A miniatura também aparece entre os itens recentes da Home.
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
      // A foto antiga só sai depois que a nova terminou de enviar; assim uma
      // falha de rede nunca deixa o item sem a imagem que já estava salva.
      const uploadedImage = upload ? await uploadNodeImage(nodeId, upload) : undefined;
      await Promise.all(removeImageIds.map((imageId) => deleteNodeImage(nodeId, imageId)));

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
    // Um DELETE pode falhar depois do upload já ter sido concluído. A
    // invalidação faz a interface refletir o estado real mesmo nessa falha parcial.
    onError: (_, variables) =>
      invalidateImagesAndList(queryClient, variables.nodeId, variables.parentId),
  });
}
