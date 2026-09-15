import { useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useItemActions } from '@/features/nodes/hooks/use-item-actions';
import { useMoveNodeMutation } from '@/features/nodes/hooks/use-move-node-mutation';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useDeleteNodeImageMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useNodeChildrenQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { usePhotoGate } from '@/features/nodes/hooks/use-photo-gate';
import { openItemPhotos } from '@/features/nodes/services/open-item-photos';
import type { NodeDetails, NodeImage } from '@/features/nodes/types/node.types';
import { getApiErrorMessage } from '@/shared/services/api-error';

const INLINE_NOTE_MAX_LENGTH = 48;

export function useItemDetails({ node, images, history }: NodeDetails, onRefresh: () => void) {
  const insets = useSafeAreaInsets();
  const gate = usePhotoGate();
  const environmentQuery = useNodeQuery(node.parentId ?? undefined);
  const childrenQuery = useNodeChildrenQuery(node.childrenCount > 0 ? node.id : undefined);
  const moveMutation = useMoveNodeMutation(node.id, node.parentId);
  const deleteImageMutation = useDeleteNodeImageMutation(node.id, node.parentId);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [remindRequest, setRemindRequest] = useState(0);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const { openItemActions, itemActionsSheet } = useItemActions({
    node,
    photoCount: images.length,
    onManagePhotos: () => openItemPhotos('manage', node, images),
    onMove: () => setPickerVisible(true),
    onRemind: () => setRemindRequest((current) => current + 1),
  });

  function addPhotos(): void {
    if (gate.requestSlot(images.length)) {
      openItemPhotos('camera', node, images);
    }
  }

  function confirmDeletePhoto(image: NodeImage): void {
    Alert.alert('Excluir foto?', 'A foto será removida permanentemente.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteImageMutation
            .mutateAsync(image.id)
            .catch((error: unknown) =>
              Alert.alert('Não foi possível excluir', getApiErrorMessage(error)),
            );
        },
      },
    ]);
  }

  const environment = environmentQuery.data;
  const environmentTitle = environment?.title ?? null;
  const note = node.description?.trim() ?? '';
  const inlineNote = note.length > 0 && note.length <= INLINE_NOTE_MAX_LENGTH;
  const children = childrenQuery.data ?? [];

  async function moveTo(parentId: string): Promise<void> {
    setPickerVisible(false);
    if (parentId === node.parentId) {
      return;
    }
    try {
      await moveMutation.mutateAsync({ parentId });
      onRefresh();
    } catch (error) {
      Alert.alert('Não foi possível mover', getApiErrorMessage(error));
    }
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
    moveMutation,
    moveTo,
    node,
    nodeActionsSheet,
    note,
    openItemActions,
    openNodeActions,
    pickerVisible,
    remindRequest,
    setPickerVisible,
  };
}

export type ItemDetailsState = ReturnType<typeof useItemDetails>;
