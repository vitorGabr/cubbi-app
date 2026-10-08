import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateNodeLists, invalidateParentNode } from '@/features/nodes/hooks/invalidate-nodes';
import { invalidateImagesAndList } from '@/features/nodes/hooks/use-node-image-mutations';
import { uploadNodeImage } from '@/features/nodes/services/apis';
import { savePhotoItems } from '@/features/photo-catalog/services/apis/photo-catalog';
import type {
  PhotoCatalogPlace,
  PhotoItemToSave,
} from '@/features/photo-catalog/types/photo-catalog.types';
import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import { haptics } from '@/shared/lib/haptics';

type SavePhotoItemsVariables = {
  items: PhotoItemToSave[];
  photoUri: string;
};

export function useSavePhotoItemsMutation(place: PhotoCatalogPlace) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ items }: SavePhotoItemsVariables) => savePhotoItems(place.id, items),
    onError: haptics.error,
    onSuccess: async (_, { photoUri }) => {
      haptics.success();
      await Promise.all([
        invalidateNodeLists(queryClient, [place.id]),
        invalidateParentNode(queryClient, place.id),
        queryClient.invalidateQueries({ queryKey: subscriptionKeys.current() }),
      ]);
      void keepPhotoOnPlace(queryClient, place, photoUri);
    },
  });
}

function keepPhotoOnPlace(
  queryClient: QueryClient,
  place: PhotoCatalogPlace,
  photoUri: string,
): Promise<void> {
  if (place.parentId === null) {
    return Promise.resolve();
  }

  return uploadNodeImage(place.id, { uri: photoUri })
    .then(() => invalidateImagesAndList(queryClient, place.id, place.parentId))
    .then(
      () => undefined,
      () => undefined,
    );
}
