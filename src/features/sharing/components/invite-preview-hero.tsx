import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { ShareInvitePreview } from '@/features/sharing/types/share.types';
import { Avatar } from '@/shared/components/ui/avatar';

type InvitePreviewHeroProps = {
  preview: ShareInvitePreview;
};

export function InvitePreviewHero({ preview }: InvitePreviewHeroProps) {
  const { t } = useTranslation('invites');
  const { inviter, share } = preview;
  const others = Math.max(share.peopleCount - 1, 0);

  return (
    <View className="items-center gap-4.5 px-7">
      <View className="flex-row items-center">
        <View className="rounded-full border-4 border-white/20">
          <Avatar imageUri={inviter.image} name={inviter.name} size="lg" />
        </View>
        {others > 0 ? (
          <View className="-ml-4.5 h-14.5 w-14.5 items-center justify-center rounded-full border-4 border-white/20 bg-white">
            <Text className="font-sans-extrabold text-lg text-primary">+{others}</Text>
          </View>
        ) : null}
      </View>
      <View className="items-center">
        <Text className="font-sans text-subhead text-white/80">
          {t('preview.invitedBy', { name: inviter.name })}
        </Text>
        <Text
          className="mt-1 text-center font-sans-extrabold text-4xl leading-10 tracking-tighter text-white"
          numberOfLines={2}>
          {share.title}
        </Text>
      </View>
    </View>
  );
}
