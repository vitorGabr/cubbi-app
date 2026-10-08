import { useMutation } from '@tanstack/react-query';

import { requestEmailSignIn, verifyEmailSignIn } from '@/features/auth/services/apis';
import { haptics } from '@/shared/lib/haptics';

export function useRequestEmailSignInMutation() {
  return useMutation({ mutationFn: requestEmailSignIn });
}

export function useVerifyEmailSignInMutation() {
  return useMutation({
    mutationFn: verifyEmailSignIn,
    onSuccess: haptics.success,
    onError: haptics.error,
  });
}
