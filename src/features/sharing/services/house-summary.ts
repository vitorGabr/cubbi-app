import type { Loan, LoanList } from '@/features/loans/types/loan.types';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import { sortedCopy } from '@/shared/lib/sorted-copy';

export type HouseLoanSummary = {
  out: number;
  overdue: number;
};

export function houseLoanSummary(
  loans: LoanList | undefined,
  houseNodeId: string,
): HouseLoanSummary {
  const inHouse = new Map<string, Loan>();

  for (const loan of [...(loans?.lent ?? []), ...(loans?.borrowed ?? [])]) {
    if (loan.node.path[0]?.id === houseNodeId && loan.status !== 'returned') {
      inHouse.set(loan.id, loan);
    }
  }

  const active = [...inHouse.values()];

  return {
    out: active.length,
    overdue: active.filter((loan) => loan.status === 'overdue').length,
  };
}

export function latestOpenRequest(requests: readonly ShareRequest[] | undefined) {
  const open = requests?.filter((request) => request.status === 'open') ?? [];

  return (
    sortedCopy(open, (left, right) => right.createdAt.localeCompare(left.createdAt))[0] ?? null
  );
}
