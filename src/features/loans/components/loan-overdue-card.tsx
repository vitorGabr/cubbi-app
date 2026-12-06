import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { LoanMode } from '@/features/loans/components/loan-row';
import {
  borrowerFirstName,
  formatLoanDate,
  lenderFirstName,
  loanIconOf,
  overdueBadgeLabel,
} from '@/features/loans/services/loan-display';
import { overdueDays } from '@/features/loans/services/loan-schedule';
import type { Loan } from '@/features/loans/types/loan.types';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { GlyphTile } from '@/shared/components/ui/glyph';

type LoanOverdueCardProps = {
  loan: Loan;
  mode: LoanMode;
  now: Date;
  returning: boolean;
  onPress?: () => void;
  onRemind: () => void;
  onReturned: () => void;
};

export function LoanOverdueCard({
  loan,
  mode,
  now,
  returning,
  onPress,
  onRemind,
  onReturned,
}: LoanOverdueCardProps) {
  const { t } = useTranslation('loans');
  const name = borrowerFirstName(loan);
  const counterpart = mode === 'lent' ? name : lenderFirstName(loan);

  return (
    <Pressable
      accessibilityRole="button"
      className="gap-3 rounded-xl border-[1.5px] border-destructive-border bg-card px-4 py-3.5"
      disabled={!onPress}
      onPress={onPress}>
      <View className="flex-row items-center gap-3">
        <GlyphTile name={loanIconOf(loan)} size={44} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-base text-foreground" numberOfLines={1}>
            {loan.node.title}
          </Text>
          <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
            {t('list.withAgreed', {
              name: counterpart,
              date: formatLoanDate(loan.dueOn),
            })}
          </Text>
        </View>
        <Badge label={overdueBadgeLabel(overdueDays(loan.dueOn, now))} variant="destructive" />
      </View>
      {mode === 'lent' ? (
        <View className="flex-row gap-2">
          <Button
            className="flex-1"
            label={t('list.remind', { name })}
            size="sm"
            onPress={onRemind}
          />
          <Button
            className="flex-1"
            label={t('list.alreadyReturned')}
            pending={returning}
            size="sm"
            variant="secondary"
            onPress={onReturned}
          />
        </View>
      ) : null}
    </Pressable>
  );
}
