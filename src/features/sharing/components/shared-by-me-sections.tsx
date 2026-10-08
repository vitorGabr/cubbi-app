import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { LentLoansSection } from '@/features/loans/components/share-loan-sections';
import { useActiveLentLoans } from '@/features/loans/hooks/use-active-loans';
import { ShareCard } from '@/features/sharing/components/share-card';
import { ShareSection } from '@/features/sharing/components/share-section';
import {
  roomsCountLabel,
  itemsCountLabel,
  sharedRoomSubtitle,
} from '@/features/sharing/services/share-display';
import { shareParticipants } from '@/features/sharing/services/share-participants';
import type { Share } from '@/features/sharing/types/share.types';

type SharedByMeSectionsProps = {
  owned: readonly Share[];
};

export function SharedByMeSections({ owned }: SharedByMeSectionsProps) {
  const { t } = useTranslation('sharing');
  const homes = owned.filter((share) => share.kind === 'home');
  const rooms = owned.filter((share) => share.kind === 'room');
  const loans = useActiveLentLoans();

  if (owned.length === 0 && loans.length === 0) {
    return (
      <View className="items-center py-10">
        <Text className="text-center font-sans text-subhead text-muted-foreground">
          {t('list.mineEmpty')}
        </Text>
      </View>
    );
  }

  return (
    <>
      <ShareSection title={t('list.homes')}>
        {homes.map((share) => (
          <ShareCard
            key={share.id}
            people={shareParticipants(share).slice(1)}
            share={share}
            subtitle={`${roomsCountLabel(share.roomsCount)} · ${itemsCountLabel(share.itemsCount)}`}
            onPress={() => router.push(`/shares/${share.id}`)}
          />
        ))}
      </ShareSection>
      <ShareSection title={t('list.looseRooms')}>
        {rooms.map((share) => (
          <ShareCard
            key={share.id}
            people={shareParticipants(share).slice(1)}
            share={share}
            subtitle={sharedRoomSubtitle(share)}
            onPress={() => router.push(`/shares/${share.id}`)}
          />
        ))}
      </ShareSection>
      <LentLoansSection loans={loans} />
    </>
  );
}
