import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BorrowedLoansSection } from '@/features/loans/components/share-loan-sections';
import { useActiveBorrowedLoans } from '@/features/loans/hooks/use-active-loans';
import { ShareCard } from '@/features/sharing/components/share-card';
import { ShareReceivedCard } from '@/features/sharing/components/share-received-card';
import { ShareSection } from '@/features/sharing/components/share-section';
import { joinedShareSubtitle } from '@/features/sharing/services/share-display';
import { shareParticipants } from '@/features/sharing/services/share-participants';
import type { Share, ShareInvitePreview } from '@/features/sharing/types/share.types';

type SharedWithMeSectionsProps = {
  invites: readonly ShareInvitePreview[];
  joined: readonly Share[];
};

export function SharedWithMeSections({ invites, joined }: SharedWithMeSectionsProps) {
  const { t } = useTranslation('sharing');
  const homes = joined.filter((share) => share.kind === 'home');
  const rooms = joined.filter((share) => share.kind === 'room');
  const loans = useActiveBorrowedLoans();

  if (invites.length === 0 && joined.length === 0 && loans.length === 0) {
    return (
      <View className="items-center py-10">
        <Text className="text-center font-sans text-subhead text-muted-foreground">
          {t('list.withMeEmpty')}
        </Text>
      </View>
    );
  }

  return (
    <>
      {invites.length > 0 ? (
        <View className="gap-3">
          {invites.map((invite) => (
            <ShareReceivedCard invite={invite} key={invite.code} />
          ))}
        </View>
      ) : null}
      <ShareSection title={t('list.homes')}>
        {homes.map((share) => (
          <ShareCard
            key={share.id}
            people={shareParticipants(share)}
            share={share}
            subtitle={joinedShareSubtitle(share)}
            onPress={() => router.push(`/shares/${share.id}`)}
          />
        ))}
      </ShareSection>
      <ShareSection title={t('list.joinedRooms')}>
        {rooms.map((share) => (
          <ShareCard
            key={share.id}
            people={shareParticipants(share)}
            share={share}
            subtitle={joinedShareSubtitle(share)}
            onPress={() => router.push(`/nodes/${share.nodeId}`)}
          />
        ))}
      </ShareSection>
      <BorrowedLoansSection loans={loans} />
    </>
  );
}
