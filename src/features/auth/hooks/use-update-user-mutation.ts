import { useMutation } from '@tanstack/react-query';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { updateUser } from '@/features/auth/services/apis';

export function useUpdateUserMutation() {
  const { refreshSession } = useAuthSession();

  return useMutation({
    mutationFn: updateUser,

    onSuccess: refreshSession,
  });
}
