import { useMutation } from '@tanstack/react-query';

import { changePassword } from '@/features/auth/services/apis';

export function useChangePasswordMutation() {
  return useMutation({ mutationFn: changePassword });
}
