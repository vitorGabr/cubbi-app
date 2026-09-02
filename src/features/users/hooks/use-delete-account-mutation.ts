import { useMutation } from '@tanstack/react-query';

import { deleteAccount } from '@/features/users/services/apis/delete-account';

export function useDeleteAccountMutation() {
  return useMutation({ mutationFn: deleteAccount, retry: false });
}
