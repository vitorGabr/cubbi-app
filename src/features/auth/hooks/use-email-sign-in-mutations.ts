import { useMutation } from '@tanstack/react-query';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { requestEmailSignIn, verifyEmailSignIn } from '@/features/auth/services/apis';

export function useRequestEmailSignInMutation() {
  return useMutation({ mutationFn: requestEmailSignIn });
}

export function useVerifyEmailSignInMutation() {
  const { refreshSession } = useAuthSession();

  return useMutation({
    mutationFn: verifyEmailSignIn,
    onSuccess: refreshSession,
  });
}
