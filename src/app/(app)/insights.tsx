import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import {
  DeadlinesSection,
  NodeListSection,
  ValueSection,
} from '@/features/insights/components/insights-sections';
import { useInsightsQuery } from '@/features/insights/hooks/use-insights-query';
import { hasInsights } from '@/features/insights/services/insights-sections';
import { toIsoDate } from '@/features/properties/services/property-rules';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

export default function InsightsScreen() {
  const { t } = useTranslation(['insights', 'common']);
  const insightsQuery = useInsightsQuery();
  const pullToRefresh = usePullToRefresh(() => insightsQuery.refetch());
  const today = toIsoDate(useMountTime());
  const insights = insightsQuery.data;

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="grow gap-6 px-5 pb-10"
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
        <ScreenHeader subtitle={t('insights:subtitle')} title={t('insights:title')} />

        {isFirstLoad(insightsQuery) ? (
          <CenteredInView>
            <LoadingState label={t('insights:loading')} />
          </CenteredInView>
        ) : isWaitingForNetwork(insightsQuery) ? (
          <CenteredInView>
            <OfflineState />
          </CenteredInView>
        ) : insightsQuery.isError || !insights ? (
          <CenteredInView>
            <ErrorState error={insightsQuery.error} onRetry={() => void insightsQuery.refetch()} />
          </CenteredInView>
        ) : hasInsights(insights) ? (
          <View className="gap-7">
            <DeadlinesSection deadlines={insights.deadlines} today={today} />
            <ValueSection value={insights.value} />
            <NodeListSection nodes={insights.outOfStock} title={t('insights:outOfStock.title')} />
            <NodeListSection nodes={insights.damaged} title={t('insights:damaged.title')} />
          </View>
        ) : (
          <CenteredInView>
            <EmptyState
              description={t('insights:empty.description')}
              illustration="caixa-vazia"
              title={t('insights:empty.title')}
            />
          </CenteredInView>
        )}
      </ScrollView>
    </Screen>
  );
}
