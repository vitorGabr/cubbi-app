import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useCSSVariable } from 'uniwind';

import { Button } from '@/shared/components/ui/button';
import { Text } from '@/shared/components/ui/text';

const QR_SIZE = 184;

type InviteQrCardProps = {
  url: string;
  onClose: () => void;
};

export function InviteQrCard({ url, onClose }: InviteQrCardProps) {
  const { t } = useTranslation('invites');
  const foreground = useCSSVariable('--color-foreground');
  const background = useCSSVariable('--color-card');

  return (
    <View className="items-center gap-3 rounded-lg border border-border-soft bg-card p-4">
      <QRCode
        backgroundColor={typeof background === 'string' ? background : undefined}
        color={typeof foreground === 'string' ? foreground : undefined}
        size={QR_SIZE}
        value={url}
      />
      <Text className="text-center" variant="caption">
        {t('invite.qr.caption')}
      </Text>
      <Button label={t('invite.qr.close')} size="sm" variant="outline" onPress={onClose} />
    </View>
  );
}
