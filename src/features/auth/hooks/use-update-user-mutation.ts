import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateUser } from '@/features/auth/services/apis';
import { userKeys } from '@/shared/services/user.keys';

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.me() }),
  });
}
