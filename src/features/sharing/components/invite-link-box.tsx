import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { inviteDisplayUrl } from '@/features/sharing/services/invite-link';
import { Button } from '@/shared/components/ui/button';
import { Text } from '@/shared/components/ui/text';

type InviteLinkBoxProps = {
  url: string | undefined;
  pending: boolean;
  disabled: boolean;
  copied: boolean;
  onCopy: () => void;
};

export function InviteLinkBox({ url, pending, disabled, copied, onCopy }: InviteLinkBoxProps) {
  const { t } = useTranslation('invites');

  return (
    <View className="flex-row items-center gap-2.5 rounded-lg bg-secondary py-3 pl-4 pr-3">
      <View className="min-w-0 flex-1">
        <Text variant="label">{t('invite.linkLabel')}</Text>
        {url ? (
          <Text numberOfLines={1} variant="body-strong">
            {inviteDisplayUrl(url)}
          </Text>
        ) : (
          <Text numberOfLines={1} variant="caption">
            {t('invite.linkPending')}
          </Text>
        )}
      </View>
      <Button
        disabled={disabled}
        label={copied ? t('invite.copied') : t('invite.copy')}
        pending={pending}
        size="sm"
        variant="outline"
        onPress={onCopy}
      />
    </View>
  );
}
