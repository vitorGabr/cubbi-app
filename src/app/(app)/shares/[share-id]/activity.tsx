import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView } from 'react-native';

import { ActivityFeed } from '@/features/sharing/components/activity-feed';
import { ShareDetailGate } from '@/features/sharing/components/share-detail-gate';
import {
  SHARE_ACTIVITY_LIMIT,
  shareActivityQueryOptions,
} from '@/features/sharing/hooks/share-request.query-options';
import { shareQueryOptions } from '@/features/sharing/hooks/share.query-options';
import type { Share } from '@/features/sharing/types/share.types';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad } from '@/shared/lib/query-status';

export default function ShareActivityScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();
  const shareQuery = useQuery(shareQueryOptions(shareId));

  return (
    <ShareDetailGate query={shareQuery}>
      {(share) => <ShareActivity share={share} />}
    </ShareDetailGate>
  );
}

function ShareActivity({ share }: { share: Share }) {
  const { t } = useTranslation('requests');
  const activityQuery = useQuery(shareActivityQueryOptions(share.id, SHARE_ACTIVITY_LIMIT));
  const pullToRefresh = usePullToRefresh(() => activityQuery.refetch());

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-10"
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
        <ScreenHeader
          subtitle={t('activity.screenSubtitle', { title: share.title })}
          title={t('activity.screenTitle')}
        />

        {isFirstLoad(activityQuery) ? <LoadingState /> : null}
        {activityQuery.isError ? (
          <ErrorState error={activityQuery.error} onRetry={() => void activityQuery.refetch()} />
        ) : null}
        {activityQuery.isSuccess ? <ActivityFeed activities={activityQuery.data} /> : null}
      </ScrollView>
    </Screen>
  );
}
