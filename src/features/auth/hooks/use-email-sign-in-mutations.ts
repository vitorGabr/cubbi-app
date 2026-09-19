import { useMutation } from '@tanstack/react-query';

import { requestEmailSignIn, verifyEmailSignIn } from '@/features/auth/services/apis';

export function useRequestEmailSignInMutation() {
  return useMutation({ mutationFn: requestEmailSignIn });
}

export function useVerifyEmailSignInMutation() {
  return useMutation({ mutationFn: verifyEmailSignIn });
}
