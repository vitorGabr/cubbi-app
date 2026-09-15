import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';
import { deleteNodeImage } from '@/features/nodes/services/apis';
import type { NodeDetails, NodeImage } from '@/features/nodes/types/node.types';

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

function removeCachedImage(queryClient: QueryClient, nodeId: string, imageId: string): void {
  const withoutImage = (images: NodeImage[]) => images.filter((image) => image.id !== imageId);

  queryClient.setQueryData<NodeImage[]>(nodeKeys.images(nodeId), (images) =>
    images ? withoutImage(images) : images,
  );
  queryClient.setQueryData<NodeDetails>(nodeKeys.bundle(nodeId), (details) =>
    details ? { ...details, images: withoutImage(details.images) } : details,
  );
}

export function useDeleteNodeImageMutation(nodeId: string, parentId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (imageId: string) => deleteNodeImage(nodeId, imageId),
    onSuccess: (_, imageId) => {
      removeCachedImage(queryClient, nodeId, imageId);
      return invalidateImagesAndList(queryClient, nodeId, parentId);
    },
  });
}
