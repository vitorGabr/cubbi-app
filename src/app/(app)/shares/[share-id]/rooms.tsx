import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { ShareDetailGate } from '@/features/sharing/components/share-detail-gate';
import { ShareRoomRow } from '@/features/sharing/components/share-room-row';
import { ShareSection } from '@/features/sharing/components/share-section';
import {
  shareQueryOptions,
  shareRoomsQueryOptions,
} from '@/features/sharing/hooks/share.query-options';
import { itemsCountLabel } from '@/features/sharing/services/share-display';
import {
  isShareOwner,
  roomParticipants,
  shareParticipants,
} from '@/features/sharing/services/share-participants';
import type { Share } from '@/features/sharing/types/share.types';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad } from '@/shared/lib/query-status';

export default function ShareRoomsScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();
  const shareQuery = useQuery(shareQueryOptions(shareId));

  return (
    <ShareDetailGate query={shareQuery}>{(share) => <ShareRooms share={share} />}</ShareDetailGate>
  );
}

function ShareRooms({ share }: { share: Share }) {
  const { t } = useTranslation('sharing');
  const owner = isShareOwner(share);
  const roomsQuery = useQuery(shareRoomsQueryOptions(share.id));
  const pullToRefresh = usePullToRefresh(() => roomsQuery.refetch());

  const rooms = roomsQuery.data ?? [];
  const sharedRooms = owner ? rooms.filter((room) => room.shared) : rooms;
  const privateRooms = owner ? rooms.filter((room) => !room.shared) : [];
  const participants = shareParticipants(share);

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
          action={
            owner
              ? {
                  label: t('rooms.edit'),
                  onPress: () => router.push(`/shares/${share.id}/people`),
                }
              : undefined
          }
          subtitle={t('rooms.subtitle', { title: share.title, count: sharedRooms.length })}
          title={t('rooms.title')}
        />

        {isFirstLoad(roomsQuery) ? <LoadingState /> : null}
        {roomsQuery.isError ? (
          <ErrorState error={roomsQuery.error} onRetry={() => void roomsQuery.refetch()} />
        ) : null}

        {roomsQuery.isSuccess && sharedRooms.length === 0 ? (
          <View className="items-center py-6">
            <Text className="text-center font-sans text-subhead text-muted-foreground">
              {t('rooms.empty')}
            </Text>
          </View>
        ) : null}

        <ShareSection title={t('detail.rooms')}>
          {sharedRooms.map((room) => (
            <ShareRoomRow
              key={room.nodeId}
              people={roomParticipants(participants, room)}
              room={room}
              subtitle={itemsCountLabel(room.itemsCount)}
              onPress={() => router.push(`/nodes/${room.nodeId}`)}
            />
          ))}
        </ShareSection>

        <ShareSection title={t('rooms.private')}>
          {privateRooms.map((room) => (
            <ShareRoomRow
              key={room.nodeId}
              room={room}
              subtitle={itemsCountLabel(room.itemsCount)}
              onPress={() => router.push(`/nodes/${room.nodeId}`)}
            />
          ))}
        </ShareSection>
      </ScrollView>
    </Screen>
  );
}
