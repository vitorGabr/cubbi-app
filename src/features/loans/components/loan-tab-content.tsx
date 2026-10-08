import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { LoanOverdueCard } from '@/features/loans/components/loan-overdue-card';
import { LoanRow, type LoanMode } from '@/features/loans/components/loan-row';
import type { LoanActions } from '@/features/loans/hooks/use-loan-actions';
import { groupLoans } from '@/features/loans/services/loan-schedule';
import type { Loan } from '@/features/loans/types/loan.types';
import { ShareSection } from '@/features/sharing/components/share-section';

type LoanTabContentProps = {
  mode: LoanMode;
  loans: readonly Loan[];
  now: Date;
  actions: LoanActions;
};

export function LoanTabContent({ mode, loans, now, actions }: LoanTabContentProps) {
  const { t } = useTranslation('loans');
  const lent = mode === 'lent';
  const { overdue, out, returned } = groupLoans(loans);

  if (loans.length === 0) {
    return (
      <View className="items-center py-10">
        <Text className="text-center font-sans text-subhead text-muted-foreground">
          {lent ? t('list.emptyLent') : t('list.emptyBorrowed')}
        </Text>
      </View>
    );
  }

  function openLoan(loan: Loan): (() => void) | undefined {
    return lent ? () => actions.open(loan) : undefined;
  }

  return (
    <>
      {overdue.length > 0 ? (
        <View className="gap-3">
          {overdue.map((loan) => (
            <LoanOverdueCard
              key={loan.id}
              loan={loan}
              mode={mode}
              now={now}
              returning={actions.returningId === loan.id}
              onPress={openLoan(loan)}
              onRemind={() => actions.remind(loan)}
              onReturned={() => actions.markReturned(loan)}
            />
          ))}
        </View>
      ) : null}
      <ShareSection title={t('sections.out')}>
        {out.map((loan) => (
          <LoanRow key={loan.id} loan={loan} mode={mode} onPress={openLoan(loan)} />
        ))}
      </ShareSection>
      <ShareSection title={t('sections.returned')}>
        {returned.map((loan) => (
          <LoanRow key={loan.id} loan={loan} mode={mode} onPress={openLoan(loan)} />
        ))}
      </ShareSection>
    </>
  );
}
