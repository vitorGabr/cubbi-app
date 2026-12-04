import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { nodeImagesQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { useNodeDetailsQuery } from '@/features/nodes/hooks/use-node-query';
import { parentTrail } from '@/features/nodes/services/location-trail';
import { useCopyText } from '@/features/sharing/hooks/use-copy-text';
import { useSendLocationMutation } from '@/features/sharing/hooks/use-send-location-mutation';
import { sharesQueryOptions } from '@/features/sharing/hooks/share.query-options';
import { locationLabel } from '@/features/sharing/services/location-label';
import { locationMessage } from '@/features/sharing/services/location-message';
import {
  shareInviteMessage,
  shareInviteOnWhatsApp,
} from '@/features/sharing/services/invite-sharing';
import type { Share } from '@/features/sharing/types/share.types';
import { track } from '@/shared/analytics/analytics';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useLocationShare(nodeId: string) {
  const { t } = useTranslation('requests');
  const detailsQuery = useNodeDetailsQuery(nodeId);
  const sharesQuery = useQuery(sharesQueryOptions());
  const sendMutation = useSendLocationMutation();
  const [includePhoto, setIncludePhoto] = useState(true);
  const [sentShareIds, setSentShareIds] = useState<readonly string[]>([]);
  const [pendingShareId, setPendingShareId] = useState<string | null>(null);
  const clipboard = useCopyText();

  const details = detailsQuery.data;
  const node = details?.node;
  const path = details?.path ?? [];
  const parentId = node?.parentId ?? null;
  const placeImagesQuery = useQuery({
    ...nodeImagesQueryOptions(parentId ?? ''),
    enabled: parentId !== null,
  });

  const allShares = [...(sharesQuery.data?.owned ?? []), ...(sharesQuery.data?.joined ?? [])];
  const shares = allShares.filter((share) => path.some((step) => step.id === share.nodeId));
  const root = shares.find((share) => share.nodeId === path[0]?.id);
  const place = locationLabel(parentTrail(path), root?.nodeId);
  const photoUrl = placeImagesQuery.data?.[0]?.url ?? details?.images[0]?.url ?? null;
  const message = node
    ? locationMessage({ title: node.title, place, photoUrl: includePhoto ? photoUrl : null })
    : '';

  function sendToShare(share: Share): void {
    if (!node || pendingShareId !== null || sentShareIds.includes(share.id)) {
      return;
    }

    setPendingShareId(share.id);
    sendMutation.mutate(
      { shareId: share.id, nodeId: node.id, title: node.title },
      {
        onSuccess: () => {
          setSentShareIds((current) => [...current, share.id]);
          track('share_where_sent', { channel: 'house' });
        },
        onError: (error) => Alert.alert(t('share.failed'), getApiErrorMessage(error)),
        onSettled: () => setPendingShareId(null),
      },
    );
  }

  return {
    node,
    place,
    photoUrl,
    shares,
    includePhoto,
    setIncludePhoto,
    sentShareIds,
    pendingShareId,
    loading: detailsQuery.isPending,
    ready: node !== undefined,
    sendToShare,
    shareOnWhatsApp: () => {
      void shareInviteOnWhatsApp(message).then((sent) => {
        if (sent) track('share_where_sent', { channel: 'whatsapp' });
      });
    },
    copied: clipboard.copied,
    copyMessage: () => {
      void clipboard.copy(message).then(() => {
        track('share_where_sent', { channel: 'copy' });
      });
    },
    shareWithSystem: () => {
      void shareInviteMessage(message).then((sent) => {
        if (sent) track('share_where_sent', { channel: 'share' });
      });
    },
  };
}
