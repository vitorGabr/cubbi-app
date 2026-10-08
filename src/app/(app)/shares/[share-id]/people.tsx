import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { ShareDetailGate } from '@/features/sharing/components/share-detail-gate';
import { ShareMemberRow } from '@/features/sharing/components/share-member-row';
import { SharePendingRow } from '@/features/sharing/components/share-pending-row';
import { ShareRoomRow } from '@/features/sharing/components/share-room-row';
import { ShareSection } from '@/features/sharing/components/share-section';
import {
  shareInvitesQueryOptions,
  shareQueryOptions,
  shareRoomsQueryOptions,
} from '@/features/sharing/hooks/share.query-options';
import { useShareExit } from '@/features/sharing/hooks/use-share-exit';
import { useShareMemberActions } from '@/features/sharing/hooks/use-share-member-actions';
import {
  useResendShareInviteMutation,
  useSetShareRoomMutation,
} from '@/features/sharing/hooks/use-share-mutations';
import { itemsCountLabel, ownerLabel, roleLabel } from '@/features/sharing/services/share-display';
import { isShareOwner } from '@/features/sharing/services/share-participants';
import type { Share } from '@/features/sharing/types/share.types';
import { ListGroup, ListRow } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { Switch } from '@/shared/components/ui/switch';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function SharePeopleScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();
  const shareQuery = useQuery(shareQueryOptions(shareId));

  return (
    <ShareDetailGate query={shareQuery}>{(share) => <SharePeople share={share} />}</ShareDetailGate>
  );
}

function SharePeople({ share }: { share: Share }) {
  const { t } = useTranslation('sharing');
  const { session } = useAuthSession();
  const viewerId = session?.user.id;
  const owner = isShareOwner(share);
  const invitesQuery = useQuery({ ...shareInvitesQueryOptions(share.id), enabled: owner });
  const roomsQuery = useQuery({ ...shareRoomsQueryOptions(share.id), enabled: owner });
  const setRoom = useSetShareRoomMutation(share.id);
  const resendInvite = useResendShareInviteMutation(share.id);
  const { openMember, memberActionsSheet } = useShareMemberActions(share.id);
  const exit = useShareExit(share, viewerId);

  if (exit.leaving) {
    return <Screen background="inset" />;
  }

  const pendingInvites = (invitesQuery.data ?? []).filter((invite) => invite.state === 'pending');
  const rooms = roomsQuery.data ?? [];

  function showError(error: unknown): void {
    Alert.alert(t('errors.title'), getApiErrorMessage(error));
  }

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}>
        <ScreenHeader title={share.title} />

        <ShareSection title={t('people.people')}>
          <ShareMemberRow
            participant={{ name: share.owner.name, imageUri: share.owner.image }}
            subtitle={share.owner.userId === viewerId ? t('people.you') : share.owner.email}
            value={ownerLabel(share.kind)}
          />
          {share.members.map((member) => (
            <ShareMemberRow
              key={member.id}
              participant={{ name: member.name, imageUri: member.image }}
              subtitle={
                member.userId === viewerId
                  ? `${t('people.you')} · ${roleLabel(member.role)}`
                  : roleLabel(member.role)
              }
              onPress={owner ? () => openMember(member) : undefined}
            />
          ))}
          {pendingInvites.map((invite) => (
            <SharePendingRow
              invite={invite}
              key={invite.id}
              resending={resendInvite.isPending && resendInvite.variables === invite.id}
              onResend={() => resendInvite.mutate(invite.id, { onError: showError })}
            />
          ))}
        </ShareSection>

        {owner ? (
          <ShareSection title={t('people.rooms')}>
            {rooms.map((room) => (
              <ShareRoomRow
                key={room.nodeId}
                room={room}
                subtitle={room.shared ? itemsCountLabel(room.itemsCount) : t('people.onlyYou')}
                trailing={
                  <Switch
                    accessibilityLabel={room.title}
                    disabled={setRoom.isPending && setRoom.variables.nodeId === room.nodeId}
                    value={room.shared}
                    onValueChange={(shared) =>
                      setRoom.mutate({ nodeId: room.nodeId, shared }, { onError: showError })
                    }
                  />
                }
              />
            ))}
          </ShareSection>
        ) : null}

        {exit.canExit ? (
          <ListGroup>
            <ListRow
              chevron={false}
              destructive
              disabled={exit.pending}
              icon="logout"
              title={exit.exitLabel}
              onPress={exit.confirmExit}
            />
          </ListGroup>
        ) : null}
      </ScrollView>

      {memberActionsSheet}
    </Screen>
  );
}
