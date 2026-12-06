import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Text, View } from 'react-native';

import { activeLoanQueryOptions } from '@/features/loans/hooks/loan.query-options';
import { useReturnLoanMutation } from '@/features/loans/hooks/use-loan-mutations';
import {
  borrowerFirstName,
  formatLoanDate,
  lateLabel,
  loanIconOf,
} from '@/features/loans/services/loan-display';
import { overdueDays } from '@/features/loans/services/loan-schedule';
import type { Loan } from '@/features/loans/types/loan.types';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { ListRow } from '@/shared/components/ui/list-row';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { getApiErrorMessage } from '@/shared/services/api-error';

type NodeLoanSectionProps = {
  nodeId: string;
};

export function NodeLoanSection({ nodeId }: NodeLoanSectionProps) {
  const { t } = useTranslation('loans');
  const loanQuery = useQuery(activeLoanQueryOptions(nodeId));

  if (loanQuery.data === undefined) {
    return null;
  }

  return (
    <View className="gap-2.5">
      <SectionTitle title={t('node.title')} variant="overline" />
      <Card variant="outlined">
        {loanQuery.data ? (
          <ActiveLoan loan={loanQuery.data} />
        ) : (
          <ListRow
            icon="person"
            subtitle={t('node.lendHint')}
            title={t('node.lend')}
            onPress={() => router.push(`/nodes/${nodeId}/lend`)}
          />
        )}
      </Card>
    </View>
  );
}

function ActiveLoan({ loan }: { loan: Loan }) {
  const { t } = useTranslation(['loans', 'common']);
  const now = useMountTime();
  const returnMutation = useReturnLoanMutation();
  const late = overdueDays(loan.dueOn, now);
  const when = loan.dueOn
    ? t('loans:node.returns', { date: formatLoanDate(loan.dueOn) })
    : t('loans:node.noDate');

  return (
    <View className="gap-3 p-4">
      <View className="flex-row items-center gap-3">
        <GlyphTile name={loanIconOf(loan)} size={32} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
            {t('loans:node.lentTo', { name: borrowerFirstName(loan) })}
          </Text>
          <Text
            className={
              late > 0
                ? 'font-sans-semibold text-footnote text-destructive-foreground'
                : 'font-sans text-footnote text-muted-foreground'
            }
            numberOfLines={1}>
            {late > 0 ? lateLabel(late) : when}
          </Text>
        </View>
      </View>
      <Button
        label={t('loans:node.markReturned')}
        pending={returnMutation.isPending}
        size="sm"
        variant="secondary"
        onPress={() =>
          returnMutation.mutate(loan.id, {
            onError: (error) =>
              Alert.alert(t('loans:actions.failedTitle'), getApiErrorMessage(error)),
          })
        }
      />
    </View>
  );
}
