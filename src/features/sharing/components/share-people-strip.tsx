import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { participantLabel } from '@/features/sharing/services/share-display';
import type { ShareParticipant } from '@/features/sharing/services/share-participants';
import { AppIcon } from '@/shared/components/ui/app-icon';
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
          <View className="h-[54px] w-[54px] items-center justify-center rounded-full border-[1.5px] border-dashed border-border-strong bg-card">
            <AppIcon colorClassName="accent-primary" name="add" size={22} />
          </View>
          <Text className="font-sans-medium text-footnote text-primary" numberOfLines={1}>
            {t('detail.invite')}
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
