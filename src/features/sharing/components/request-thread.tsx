import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RequestBibiCard } from '@/features/sharing/components/request-bibi-card';
import { RequestBubble } from '@/features/sharing/components/request-bubble';
import { RequestFoundCard } from '@/features/sharing/components/request-found-card';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import { Chip } from '@/shared/components/ui/chip';
import { Icon3D } from '@/shared/components/ui/icon-3d';

const CHIP_ICON_SIZE = 18;

type RequestThreadProps = {
  request: ShareRequest;
  shareNodeId: string;
  viewerId: string | undefined;
  onUpdateLocation: () => void;
};

export function RequestThread({
  request,
  shareNodeId,
  viewerId,
  onUpdateLocation,
}: RequestThreadProps) {
  const { t } = useTranslation('requests');
  const { suggestion } = request;
  const updatable = request.status === 'open' && request.replies.length > 0 ? suggestion : null;

  return (
    <View className="gap-3.5">
      <RequestBubble
        body={request.question}
        own={request.askedBy.userId === viewerId}
        person={request.askedBy}
      />
      <RequestBibiCard shareNodeId={shareNodeId} suggestion={suggestion} />
      {request.replies.map((reply) => (
        <RequestBubble
          body={reply.body}
          key={reply.id}
          own={reply.author.userId === viewerId}
          person={reply.author}
        />
      ))}
      {updatable ? (
        <View className="items-center">
          <Chip
            label={t('request.updateLocation', { title: updatable.title })}
            size="lg"
            start={<Icon3D name="localizacao" size={CHIP_ICON_SIZE} />}
            onPress={onUpdateLocation}
          />
        </View>
      ) : null}
      {request.status === 'found' ? (
        <RequestFoundCard found={request.found} shareNodeId={shareNodeId} />
      ) : null}
    </View>
  );
}
