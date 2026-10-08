import type { Loan, LoanList } from '@/features/loans/types/loan.types';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import type { ShareRoom } from '@/features/sharing/types/share.types';
import { sortedCopy } from '@/shared/lib/sorted-copy';

export type HouseLoanSummary = {
  out: number;
  overdue: number;
};

function isActive(loan: Loan): boolean {
  return loan.status !== 'returned' && loan.returnedAt === null;
}

export function houseLoanSummary(
  loans: LoanList | undefined,
  houseNodeId: string,
): HouseLoanSummary {
  const inHouse = new Map<string, Loan>();

  for (const loan of [...(loans?.lent ?? []), ...(loans?.borrowed ?? [])]) {
    if (loan.node.path[0]?.id === houseNodeId && isActive(loan)) {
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

export function sharedRoomsCount(rooms: readonly ShareRoom[] | undefined): number {
  return rooms?.filter((room) => room.shared).length ?? 0;
}
