import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { daysUntil } from '@/features/sharing/services/share-participants';
import type { ShareInvite } from '@/features/sharing/types/share.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { ListRow } from '@/shared/components/ui/list-row';

type SharePendingRowProps = {
  invite: ShareInvite;
  resending: boolean;
  onResend: () => void;
};

export function SharePendingRow({ invite, resending, onResend }: SharePendingRowProps) {
  const { t } = useTranslation('sharing');

  return (
    <ListRow
      leading={
        <View className="h-11 w-11 items-center justify-center rounded-full bg-secondary">
          <AppIcon
            colorClassName="accent-muted-foreground"
            name={invite.email ? 'email' : 'copy'}
            size={20}
          />
        </View>
      }
      subtitle={t('people.pending', { count: daysUntil(invite.expiresAt) })}
      title={invite.email ?? t('people.linkInvite')}
      trailing={
        invite.email ? (
          <Button
            label={t('people.resend')}
            pending={resending}
            size="sm"
            variant="link"
            onPress={onResend}
          />
        ) : undefined
      }
    />
  );
}
