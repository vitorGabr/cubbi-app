import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { loanKeys } from '@/features/loans/hooks/loan.query-options';
import { createLoan, deleteLoan, returnLoan } from '@/features/loans/services/apis';
import type { CreateLoanInput } from '@/features/loans/types/loan.types';
import { shareKeys } from '@/features/sharing/hooks/share.keys';
import { track } from '@/shared/analytics/analytics';
import { haptics, withSuccessHaptic } from '@/shared/lib/haptics';

function invalidateLoans(queryClient: QueryClient): Promise<void[]> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: loanKeys.all }),
    queryClient.invalidateQueries({ queryKey: shareKeys.all }),
  ]);
}

type CreateLoanVariables = {
  nodeId: string;
  input: CreateLoanInput;
};

export function useCreateLoanMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ nodeId, input }: CreateLoanVariables) => createLoan(nodeId, input),
    onSuccess: withSuccessHaptic(() => {
      track('loan_created');
      return invalidateLoans(queryClient);
    }),
    onError: haptics.error,
  });
}

export function useReturnLoanMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (loanId: string) => returnLoan(loanId),
    onSuccess: withSuccessHaptic(() => invalidateLoans(queryClient)),
    onError: haptics.error,
  });
}

export function useDeleteLoanMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (loanId: string) => deleteLoan(loanId),
    onSuccess: () => invalidateLoans(queryClient),
    onError: haptics.error,
  });
}
