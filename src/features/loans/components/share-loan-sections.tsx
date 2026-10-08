import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { loansQueryOptions } from '@/features/loans/hooks/loan.query-options';
import {
  borrowedPillLabel,
  borrowedRowSubtitle,
  lentRowSubtitle,
  loanIconOf,
} from '@/features/loans/services/loan-display';
import { activeLoans, overdueDays } from '@/features/loans/services/loan-schedule';
import type { Loan } from '@/features/loans/types/loan.types';
import { ShareSection } from '@/features/sharing/components/share-section';
import { Badge } from '@/shared/components/ui/badge';
import { ListRow } from '@/shared/components/ui/list-row';
import { useMountTime } from '@/shared/hooks/use-mount-time';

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

function openLoans(): void {
  router.push('/loans');
}

export function LentLoansSection({ loans }: { loans: readonly Loan[] }) {
  const { t } = useTranslation('loans');
  const now = useMountTime();

  return (
    <ShareSection title={t('sections.lentItems')}>
      {loans.map((loan) => (
        <ListRow
          key={loan.id}
          icon3d={loanIconOf(loan)}
          subtitle={lentRowSubtitle(loan, now)}
          title={loan.node.title}
          onPress={openLoans}
        />
      ))}
    </ShareSection>
  );
}

export function BorrowedLoansSection({ loans }: { loans: readonly Loan[] }) {
  const { t } = useTranslation('loans');
  const now = useMountTime();

  return (
    <ShareSection title={t('sections.borrowedItems')}>
      {loans.map((loan) => {
        const pill = borrowedPillLabel(loan, now);

        return (
          <ListRow
            key={loan.id}
            icon3d={loanIconOf(loan)}
            subtitle={borrowedRowSubtitle(loan)}
            title={loan.node.title}
            trailing={
              pill ? (
                <Badge
                  label={pill}
                  variant={overdueDays(loan.dueOn, now) > 0 ? 'destructive' : 'accent'}
                />
              ) : undefined
            }
            onPress={openLoans}
          />
        );
      })}
    </ShareSection>
  );
}
