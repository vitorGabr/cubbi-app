import { useMutation, useQueryClient } from '@tanstack/react-query';

import { inventoryEntryKeys } from '@/features/inventory-entries/hooks/inventory-entry.keys';
import {
  deleteEntryImage,
  uploadEntryImage,
} from '@/features/inventory-entries/services/inventory-entry.service';
import type { LocalEntryImage } from '@/features/inventory-entries/types/inventory-entry.types';

export function useUploadEntryImageMutation(inventoryId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ entryId, image }: { entryId: string; image: LocalEntryImage }) =>
      uploadEntryImage(inventoryId, entryId, image),
    // A entry carrega `thumbnailUrl`, então as listagens também precisam recarregar.
    onSuccess: (_, variables) =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.images(inventoryId, variables.entryId),
        }),
        queryClient.invalidateQueries({ queryKey: inventoryEntryKeys.inventory(inventoryId) }),
      ]),
  });
}

export function useDeleteEntryImageMutation(inventoryId: string, entryId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (imageId: string) => deleteEntryImage(inventoryId, entryId, imageId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryEntryKeys.images(inventoryId, entryId),
        }),
        queryClient.invalidateQueries({ queryKey: inventoryEntryKeys.inventory(inventoryId) }),
      ]),
  });
}
