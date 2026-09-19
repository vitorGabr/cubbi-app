import { useMutation } from '@tanstack/react-query';

import { deleteAccount } from '@/features/users/services/apis';

export function useDeleteAccountMutation() {
  return useMutation({ mutationFn: deleteAccount });
}
