import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { LoanItemPickerSheet } from '@/features/loans/components/loan-item-picker-sheet';
import type { LoanMode } from '@/features/loans/components/loan-row';
import { LoanTabContent } from '@/features/loans/components/loan-tab-content';
import { loansQueryOptions } from '@/features/loans/hooks/loan.query-options';
import { useLoanActions } from '@/features/loans/hooks/use-loan-actions';
import { activeLoans } from '@/features/loans/services/loan-schedule';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

export default function LoansScreen() {
  const { t } = useTranslation('loans');
  const loansQuery = useQuery(loansQueryOptions());
  const pullToRefresh = usePullToRefresh(() => loansQuery.refetch());
  const actions = useLoanActions();
  const now = useMountTime();
  const [mode, setMode] = useState<LoanMode>('lent');
  const [pickerVisible, setPickerVisible] = useState(false);

  if (isWaitingForNetwork(loansQuery)) {
    return (
      <Screen background="inset">
        <ScreenHeader title={t('title')} />
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(loansQuery)) {
    return (
      <Screen background="inset">
        <ScreenHeader title={t('title')} />
        <LoadingState />
      </Screen>
    );
  }

  if (loansQuery.isError || !loansQuery.data) {
    return (
      <Screen background="inset">
        <ScreenHeader title={t('title')} />
        <ErrorState error={loansQuery.error} onRetry={() => void loansQuery.refetch()} />
      </Screen>
    );
  }

  const { lent, borrowed } = loansQuery.data;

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
      <LoanItemPickerSheet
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
