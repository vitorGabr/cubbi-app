import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';
import { deleteNodeImage, uploadNodeImage } from '@/features/nodes/services/apis';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';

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
    queryClient.invalidateQueries({ queryKey: nodeListKey(parentId) }),
    // A miniatura também aparece entre os itens recentes da árvore na Home.
    queryClient.invalidateQueries({ queryKey: nodeKeys.trees() }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.searches() }),
  ]);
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
    onSuccess: (_, variables) =>
      invalidateImagesAndList(queryClient, variables.nodeId, variables.parentId),
  });
}

export function useDeleteNodeImageMutation(nodeId: string, parentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (imageId: string) => deleteNodeImage(nodeId, imageId),
    onSuccess: () => invalidateImagesAndList(queryClient, nodeId, parentId),
  });
}
