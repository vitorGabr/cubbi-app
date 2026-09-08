import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { updateUser } from '@/features/auth/services/apis';
import { userKeys } from '@/shared/services/user.keys';

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();
  const { refreshSession } = useAuthSession();

  return useMutation({
    mutationFn: updateUser,

    onSuccess: async () => {
      await Promise.all([
        refreshSession(),
        queryClient.invalidateQueries({ queryKey: userKeys.me() }),
      ]);
    },
  });
}
