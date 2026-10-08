import type { ReactNode } from 'react';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import QrCode from 'lucide-react-native/icons/qr-code';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { withUniwind } from 'uniwind';

import { AppIcon } from '@/shared/components/ui/app-icon';

const WhatsAppIcon = withUniwind(MessageCircle);
const QrCodeIcon = withUniwind(QrCode);

type InviteShareTargetsProps = {
  disabled: boolean;
  onWhatsApp: () => void;
  onQrCode: () => void;
  onEmail: () => void;
};

export function InviteShareTargets({
  disabled,
  onWhatsApp,
  onQrCode,
  onEmail,
}: InviteShareTargetsProps) {
  const { t } = useTranslation('invites');

  return (
    <View className="flex-row gap-2.5">
      <ShareTarget
        disabled={disabled}
        icon={<WhatsAppIcon colorClassName="accent-primary" size={22} strokeWidth={2} />}
        label={t('invite.targets.whatsapp')}
        onPress={onWhatsApp}
      />
      <ShareTarget
        disabled={disabled}
        icon={<QrCodeIcon colorClassName="accent-primary" size={22} strokeWidth={2} />}
        label={t('invite.targets.qr')}
        onPress={onQrCode}
      />
      <ShareTarget
        disabled={disabled}
        icon={<AppIcon colorClassName="accent-primary" name="email" size={22} />}
        label={t('invite.targets.email')}
        onPress={onEmail}
      />
    </View>
  );
}

type ShareTargetProps = {
  label: string;
  icon: ReactNode;
  disabled: boolean;
  onPress: () => void;
};

function ShareTarget({ label, icon, disabled, onPress }: ShareTargetProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className="h-18 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-soft active:bg-secondary disabled:opacity-50"
      disabled={disabled}
      onPress={onPress}>
      {icon}
      <Text className="font-sans-semibold text-footnote text-foreground">{label}</Text>
    </Pressable>
  );
}
