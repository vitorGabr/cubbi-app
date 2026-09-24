import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useItemActions } from '@/features/nodes/hooks/use-item-actions';
import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useDeleteNodeImageMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useNodeChildrenQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { usePhotoGate } from '@/features/nodes/hooks/use-photo-gate';
import { parentTrail } from '@/features/nodes/services/location-trail';
import { openItemPhotos } from '@/features/nodes/services/open-item-photos';
import type { NodeDetails, NodeImage } from '@/features/nodes/types/node.types';
import { getApiErrorMessage } from '@/shared/services/api-error';

const INLINE_NOTE_MAX_LENGTH = 48;

export function useItemDetails(
  { node, images, history, path }: NodeDetails,
  onRefresh: () => void,
) {
  const { t } = useTranslation(['nodes', 'common']);
  const insets = useSafeAreaInsets();
  const gate = usePhotoGate();
  const environmentQuery = useNodeQuery(node.parentId ?? undefined);
  const childrenQuery = useNodeChildrenQuery(node.childrenCount > 0 ? node.id : undefined);
  const moveMutation = useMoveNodeMutation(node.id, node.parentId);
  const deleteImageMutation = useDeleteNodeImageMutation(node.id, node.parentId);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [remindRequest, setRemindRequest] = useState(0);
  const { nodeMenu, nodeActionsSheet } = useNodeActions();
  const { itemMenu, itemActionsSheet } = useItemActions({
    node,
    photoCount: images.length,
    onManagePhotos: () => openItemPhotos('manage', node, images),
    onMove: () => setPickerVisible(true),
    onRemind: requestReminder,
  });

  function requestReminder(): void {
    setRemindRequest((current) => current + 1);
  }

  function addPhotos(): void {
    if (gate.requestSlot(images.length)) {
      openItemPhotos('camera', node, images);
    }
  }

  function confirmDeletePhoto(image: NodeImage): void {
    Alert.alert(t('nodes:itemDetails.deletePhotoTitle'), t('nodes:itemDetails.deletePhotoBody'), [
      { text: t('common:cancel'), style: 'cancel' },
      {
        text: t('common:delete'),
        style: 'destructive',
        onPress: () => {
          deleteImageMutation.mutate(image.id, {
            onError: (error) =>
              Alert.alert(t('nodes:itemDetails.deleteFailed'), getApiErrorMessage(error)),
          });
        },
      },
    ]);
  }

  const environment = environmentQuery.data;
  const location = parentTrail(path);
  const environmentTitle = environment?.title ?? location.at(-1)?.title ?? null;
  const note = node.description?.trim() ?? '';
  const inlineNote = note.length > 0 && note.length <= INLINE_NOTE_MAX_LENGTH;
  const children = childrenQuery.data ?? [];

  function moveTo(parentId: string): void {
    setPickerVisible(false);
    if (!parentId || parentId === node.parentId) {
      return;
    }
    moveMutation.mutate(
      { parentId },
      {
        onSuccess: onRefresh,
        onError: (error) =>
          Alert.alert(t('nodes:itemDetails.moveFailed'), getApiErrorMessage(error)),
      },
    );
  }

  return {
    addPhotos,
    children,
    confirmDeletePhoto,
    environment,
    environmentTitle,
    gate,
    history,
    images,
    insets,
    inlineNote,
    itemActionsSheet,
    itemMenu,
    location,
    moveMutation,
    moveTo,
    node,
    nodeActionsSheet,
    note,
    nodeMenu,
    pickerVisible,
    remindRequest,
    requestReminder,
    setPickerVisible,
  };
}

export type ItemDetailsState = ReturnType<typeof useItemDetails>;
