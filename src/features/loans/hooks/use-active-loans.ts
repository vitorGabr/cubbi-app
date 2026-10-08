import { useQuery } from '@tanstack/react-query';

import { loansQueryOptions } from '@/features/loans/hooks/loan.query-options';
import { activeLoans } from '@/features/loans/services/loan-schedule';
import type { Loan } from '@/features/loans/types/loan.types';

const EMPTY: Loan[] = [];

export function useActiveLentLoans(): Loan[] {
  const { data } = useQuery({ ...loansQueryOptions(), select: (loans) => activeLoans(loans.lent) });
  return data ?? EMPTY;
}

export function useActiveBorrowedLoans(): Loan[] {
  const { data } = useQuery({
    ...loansQueryOptions(),
    select: (loans) => activeLoans(loans.borrowed),
  });
  return data ?? EMPTY;
}
