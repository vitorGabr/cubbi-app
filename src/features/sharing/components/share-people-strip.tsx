import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { participantLabel } from '@/features/sharing/services/share-display';
import type { ShareParticipant } from '@/features/sharing/services/share-participants';
import { AddAvatar } from '@/shared/components/ui/add-avatar';
import { Avatar } from '@/shared/components/ui/avatar';

type SharePeopleStripProps = {
  participants: readonly ShareParticipant[];
  viewerId: string | undefined;
  onInvite?: () => void;
};

export function SharePeopleStrip({ participants, viewerId, onInvite }: SharePeopleStripProps) {
  const { t } = useTranslation('sharing');

  return (
    <ScrollView
      contentContainerClassName="gap-4 px-5"
      horizontal
      showsHorizontalScrollIndicator={false}>
      {participants.map((participant) => (
        <View className="w-14 items-center gap-1.5" key={participant.key}>
          <Avatar imageUri={participant.imageUri} name={participant.name} size="lg" />
          <Text className="font-sans-medium text-footnote text-foreground" numberOfLines={1}>
            {participantLabel(participant, viewerId)}
          </Text>
        </View>
      ))}
      {onInvite ? (
        <Pressable
          accessibilityLabel={t('detail.invite')}
          accessibilityRole="button"
          className="w-14 items-center gap-1.5 active:opacity-70"
          onPress={onInvite}>
          <AddAvatar />
          <Text className="font-sans-medium text-footnote text-primary" numberOfLines={1}>
            {t('detail.invite')}
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
