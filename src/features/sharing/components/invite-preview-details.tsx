import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { ShareInvitePreview } from '@/features/sharing/types/share.types';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';

type InvitePreviewDetailsProps = {
  preview: ShareInvitePreview;
};

export function InvitePreviewDetails({ preview }: InvitePreviewDetailsProps) {
  const { t } = useTranslation('invites');
  const { share, role, alreadyMember } = preview;

  return (
    <View className="mx-5 gap-3.5 rounded-xl border border-white/15 bg-white/10 p-4">
      <View className="flex-row">
        <Stat label={t('preview.stats.rooms')} value={share.roomsCount} />
        <Stat label={t('preview.stats.items')} value={share.itemsCount} />
        <Stat label={t('preview.stats.people')} value={share.peopleCount} />
      </View>
      <View className="h-px bg-white/15" />
      {alreadyMember ? (
        <Bullet icon="check" text={t('preview.alreadyMember')} />
      ) : (
        <Bullet
          icon={role === 'editor' ? 'edit' : 'search'}
          text={t(role === 'editor' ? 'preview.bullets.editor' : 'preview.bullets.viewer')}
        />
      )}
      <Bullet icon="lock" text={t('preview.bullets.private')} />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-1 items-center">
      <Text className="font-sans-extrabold text-2xl text-white">{value}</Text>
      <Text className="font-sans text-xs text-white/75">{label}</Text>
    </View>
  );
}

function Bullet({ icon, text }: { icon: AppIconName; text: string }) {
  return (
    <View className="flex-row items-start gap-2.5">
      <View className="mt-px">
        <AppIcon colorClassName="accent-white" name={icon} size={18} />
      </View>
      <Text className="min-w-0 flex-1 font-sans text-sm leading-5 text-white">{text}</Text>
    </View>
  );
}
