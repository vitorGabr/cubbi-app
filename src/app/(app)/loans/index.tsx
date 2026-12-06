import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import type { LoanMode } from '@/features/loans/components/loan-row';
import { LoanTabContent } from '@/features/loans/components/loan-tab-content';
import { loansQueryOptions } from '@/features/loans/hooks/loan.query-options';
import { useLoanActions } from '@/features/loans/hooks/use-loan-actions';
import { activeLoans } from '@/features/loans/services/loan-schedule';
import { ItemPickerSheet } from '@/features/nodes/components/item-picker-sheet';
import type { LoanList } from '@/features/loans/types/loan.types';
import { QueryGate } from '@/shared/components/feedback/query-gate';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function LoansScreen() {
  const { t } = useTranslation('loans');
  const loansQuery = useQuery(loansQueryOptions());

  return (
    <QueryGate background="inset" header={<ScreenHeader title={t('title')} />} query={loansQuery}>
      {(loans) => <LoansContent loans={loans} onRefresh={() => loansQuery.refetch()} />}
    </QueryGate>
  );
}

type LoansContentProps = {
  loans: LoanList;
  onRefresh: () => Promise<unknown>;
};

function LoansContent({ loans, onRefresh }: LoansContentProps) {
  const { t } = useTranslation('loans');
  const pullToRefresh = usePullToRefresh(onRefresh);
  const actions = useLoanActions();
  const now = useMountTime();
  const [mode, setMode] = useState<LoanMode>('lent');
  const [pickerVisible, setPickerVisible] = useState(false);
  const { lent, borrowed } = loans;

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-6"
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            colorsClassName="accent-primary"
            refreshing={pullToRefresh.refreshing}
            tintColorClassName="accent-primary"
            onRefresh={pullToRefresh.onRefresh}
          />
        }
        showsVerticalScrollIndicator={false}>
        <ScreenHeader title={t('title')} />
        <SegmentedControl
          options={[
            { value: 'lent', label: `${t('tabs.lent')} · ${activeLoans(lent).length}` },
            { value: 'borrowed', label: `${t('tabs.borrowed')} · ${activeLoans(borrowed).length}` },
          ]}
          value={mode}
          onChange={setMode}
        />
        <LoanTabContent
          actions={actions}
          loans={mode === 'lent' ? lent : borrowed}
          mode={mode}
          now={now}
        />
      </ScrollView>
      <View className="px-5 pb-2 pt-2">
        <Button icon="add" label={t('list.lend')} onPress={() => setPickerVisible(true)} />
      </View>
      {actions.sheet}
      <ItemPickerSheet
        title={t('picker.title')}
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onSelect={(node) => {
          setPickerVisible(false);
          router.push(`/nodes/${node.id}/lend`);
        }}
      />
    </Screen>
  );
}
