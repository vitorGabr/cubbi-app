import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import {
  borrowerFirstName,
  formatLoanDate,
  lenderFirstName,
  loanIconOf,
} from '@/features/loans/services/loan-display';
import type { Loan } from '@/features/loans/types/loan.types';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { ListRow } from '@/shared/components/ui/list-row';

export type LoanMode = 'lent' | 'borrowed';

type LoanRowProps = {
  loan: Loan;
  mode: LoanMode;
  onPress?: () => void;
};

export function LoanRow({ loan, mode, onPress }: LoanRowProps) {
  const { t } = useTranslation('loans');
  const counterpart = mode === 'lent' ? borrowerFirstName(loan) : lenderFirstName(loan);

  if (loan.status === 'returned') {
    return (
      <View className="opacity-70">
        <ListRow
          glyph={loanIconOf(loan)}
          subtitle={t('list.returnedOn', {
            name: counterpart,
            date: formatLoanDate(loan.returnedAt),
          })}
          title={loan.node.title}
          trailing={<GlyphTile name="confirmacao" size={24} />}
          onPress={onPress}
        />
      </View>
    );
  }

  return (
    <ListRow
      glyph={loanIconOf(loan)}
      subtitle={
        mode === 'lent'
          ? t('list.with', { name: counterpart })
          : t('list.from', { name: counterpart })
      }
      title={loan.node.title}
      trailing={<LoanDue dueOn={loan.dueOn} />}
      onPress={onPress}
    />
  );
}

function LoanDue({ dueOn }: { dueOn: string | null }) {
  const { t } = useTranslation('loans');

  if (!dueOn) {
    return (
      <Text className="font-sans-bold text-footnote text-muted-foreground">{t('list.noDate')}</Text>
    );
  }

  return (
    <View className="items-end">
      <Text className="font-sans text-xs text-muted-foreground-2">{t('list.returns')}</Text>
      <Text className="font-sans-bold text-footnote text-foreground">{formatLoanDate(dueOn)}</Text>
    </View>
  );
}
