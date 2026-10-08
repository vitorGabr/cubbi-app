import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { loansQueryOptions } from '@/features/loans/hooks/loan.query-options';
import { ActivityPreview } from '@/features/sharing/components/activity-preview';
import { RequestAskEntry } from '@/features/sharing/components/request-ask-entry';
import { RequestCard } from '@/features/sharing/components/request-card';
import { ShareDetailGate } from '@/features/sharing/components/share-detail-gate';
import { ShareOverviewCards } from '@/features/sharing/components/share-overview-cards';
import { SharePeopleStrip } from '@/features/sharing/components/share-people-strip';
import {
  openShareRequestsQueryOptions,
  shareActivityQueryOptions,
} from '@/features/sharing/hooks/share-request.query-options';
import {
  shareQueryOptions,
  shareRoomsQueryOptions,
} from '@/features/sharing/hooks/share.query-options';
import { houseLoanSummary, latestOpenRequest } from '@/features/sharing/services/house-summary';
import { roomsCountLabel, shareSummary } from '@/features/sharing/services/share-display';
import { isShareOwner, shareParticipants } from '@/features/sharing/services/share-participants';
import type { Share } from '@/features/sharing/types/share.types';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function ShareDetailScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();
  const shareQuery = useQuery(shareQueryOptions(shareId));

  return (
    <ShareDetailGate query={shareQuery}>
      {(share) => <ShareDetail share={share} onRefresh={() => shareQuery.refetch()} />}
    </ShareDetailGate>
  );
}

type ShareDetailProps = {
  share: Share;
  onRefresh: () => Promise<unknown>;
};

function ShareDetail({ share, onRefresh }: ShareDetailProps) {
  const { t } = useTranslation('sharing');
  const { session } = useAuthSession();
  const owner = isShareOwner(share);
  const roomsQuery = useQuery(shareRoomsQueryOptions(share.id));
  const requestsQuery = useQuery(openShareRequestsQueryOptions(share.id));
  const activityQuery = useQuery(shareActivityQueryOptions(share.id));
  const loansQuery = useQuery(loansQueryOptions());
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([
      onRefresh(),
      roomsQuery.refetch(),
      requestsQuery.refetch(),
      activityQuery.refetch(),
      loansQuery.refetch(),
    ]),
  );

  const rooms = roomsQuery.data;
  const openRequest = latestOpenRequest(requestsQuery.data);
  const roomsSubtitle = rooms
    ? t('detail.roomsShared', {
        shared: rooms.filter((room) => room.shared).length,
        total: rooms.length,
      })
    : roomsCountLabel(share.roomsCount);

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
          action={{
            label: owner ? t('detail.manage') : t('detail.members'),
            onPress: () => router.push(`/shares/${share.id}/people`),
          }}
          subtitle={shareSummary(share)}
          title={share.title}
        />

        <View className="-mx-5">
          <SharePeopleStrip
            participants={shareParticipants(share)}
            viewerId={session?.user.id}
            onInvite={owner ? () => router.push(`/shares/${share.id}/invite`) : undefined}
          />
        </View>

        {openRequest ? (
          <RequestCard
            request={openRequest}
            onKnow={() => router.push(`/shares/${share.id}/requests/${openRequest.id}?reply=1`)}
            onOpen={() => router.push(`/shares/${share.id}/requests/${openRequest.id}`)}
          />
        ) : (
          <RequestAskEntry shareId={share.id} />
        )}

        <ShareOverviewCards
          loans={houseLoanSummary(loansQuery.data, share.nodeId)}
          roomsSubtitle={roomsSubtitle}
          onOpenLoans={() => router.push('/loans')}
          onOpenRooms={() => router.push(`/shares/${share.id}/rooms`)}
        />

        <ActivityPreview shareId={share.id} />
      </ScrollView>
    </Screen>
  );
}
