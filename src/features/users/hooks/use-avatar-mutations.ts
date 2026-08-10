import { useMutation, useQueryClient } from '@tanstack/react-query';

import { userKeys } from '@/features/users/hooks/user.keys';
import { deleteAvatar, uploadAvatar } from '@/features/users/services/apis';
import type { LocalAvatarImage, User } from '@/features/users/types/user.types';

export function useUploadAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (image: LocalAvatarImage) => uploadAvatar(image),
    // As duas rotas devolvem o usuário já atualizado, então evitamos um refetch.
    onSuccess: (user: User) => queryClient.setQueryData(userKeys.me(), user),
  });
}

export function useDeleteAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAvatar,
    onSuccess: (user: User) => queryClient.setQueryData(userKeys.me(), user),
  });
}
