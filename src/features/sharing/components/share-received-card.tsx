import { useTranslation } from 'react-i18next';
import { Alert, Text, View } from 'react-native';

import {
  useAcceptInviteMutation,
  useDeclineInviteMutation,
} from '@/features/sharing/hooks/use-share-mutations';
import { roomsCountLabel, shareIconOf } from '@/features/sharing/services/share-display';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import type { ShareInvitePreview } from '@/features/sharing/types/share.types';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { getApiErrorMessage } from '@/shared/services/api-error';

const ICON_SIZE = 44;

type ShareReceivedCardProps = {
  invite: ShareInvitePreview;
};

export function ShareReceivedCard({ invite }: ShareReceivedCardProps) {
  const { t } = useTranslation('sharing');
  const accept = useAcceptInviteMutation();
  const decline = useDeclineInviteMutation();
  const busy = accept.isPending || decline.isPending;

  function showError(error: unknown): void {
    Alert.alert(t('errors.title'), getApiErrorMessage(error));
  }

  return (
    <Card className="gap-3.5 p-4">
      <View className="flex-row items-center gap-3">
        <GlyphTile name={shareIconOf(invite.share)} size={ICON_SIZE} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
            {invite.share.title}
          </Text>
          <Text className="mt-0.5 font-sans text-footnote text-muted-foreground" numberOfLines={1}>
            {t('received.subtitle', {
              name: firstNameOf(invite.inviter.name),
              rooms: roomsCountLabel(invite.share.roomsCount),
            })}
          </Text>
        </View>
        <Badge label={t('received.badge')} variant="accent" />
      </View>
      <View className="flex-row gap-2.5">
        <Button
          className="flex-1"
          disabled={busy}
          label={t('received.accept')}
          pending={accept.isPending}
          size="sm"
          onPress={() => accept.mutate(invite.code, { onError: showError })}
        />
        <Button
          className="flex-1"
          disabled={busy}
          label={t('received.decline')}
          pending={decline.isPending}
          size="sm"
          variant="secondary"
          onPress={() => decline.mutate(invite.code, { onError: showError })}
        />
      </View>
    </Card>
  );
}
