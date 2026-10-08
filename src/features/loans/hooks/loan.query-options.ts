import { queryOptions } from '@tanstack/react-query';

import { getActiveLoan, getLoanContacts, getLoans } from '@/features/loans/services/apis';

export const loanKeys = {
  all: ['loans'] as const,

  list: () => [...loanKeys.all, 'list'] as const,
  contacts: () => [...loanKeys.all, 'contacts'] as const,
  active: (nodeId: string) => [...loanKeys.all, 'active', nodeId] as const,
};

export function loansQueryOptions() {
  return queryOptions({
    queryKey: loanKeys.list(),
    queryFn: getLoans,

    staleTime: 60_000,
  });
}

export function loanContactsQueryOptions() {
  return queryOptions({
    queryKey: loanKeys.contacts(),
    queryFn: getLoanContacts,

    staleTime: 5 * 60_000,
  });
}

export function activeLoanQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: loanKeys.active(nodeId),
    queryFn: () => getActiveLoan(nodeId),

    staleTime: 60_000,
  });
}
