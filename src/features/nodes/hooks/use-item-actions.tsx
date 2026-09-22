import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useTrashNodeItemMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import type { Node } from '@/features/nodes/types/node.types';
import {
  ActionSheet,
  type ActionSheetItem,
  type NodeMenu,
} from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ItemActionsOptions = {
  node: Node;
  photoCount: number;
  onManagePhotos: () => void;
  onMove: () => void;
  onRemind: () => void;
};

export function useItemActions({
  node,
  photoCount,
  onManagePhotos,
  onMove,
  onRemind,
}: ItemActionsOptions) {
  const { t } = useTranslation(['nodes', 'common']);
  const [visible, setVisible] = useState(false);
  const trashMutation = useTrashNodeItemMutation();

  function close(): void {
    setVisible(false);
  }

  function confirmTrash(): void {
    Alert.alert(
      t('nodes:itemActions.confirmTitle'),
      t('nodes:itemActions.confirmBody', { title: node.title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('common:delete'),
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync(node)
              .then(() => {
                close();
                router.back();
              })
              .catch((error: unknown) =>
                Alert.alert(t('nodes:itemActions.trashFailed'), getApiErrorMessage(error)),
              );
          },
        },
      ],
    );
  }

  const items: ActionSheetItem[] = [
    {
      key: 'edit',
      label: t('nodes:itemActions.edit'),
      description: t('nodes:itemActions.editDescription'),
      icon: 'edit',
      symbol: 'pencil',
      onPress: () => {
        close();
        router.push(`/nodes/${node.id}/edit`);
      },
    },
    {
      key: 'photos',
      label: t('nodes:itemActions.managePhotos'),
      description:
        photoCount === 0
          ? t('nodes:itemActions.noPhotos')
          : t('nodes:itemActions.photosDescription', { count: photoCount }),
      icon: 'gallery',
      symbol: 'photo.on.rectangle',
      onPress: () => {
        close();
        onManagePhotos();
      },
    },
    {
      key: 'move',
      label: t('nodes:itemActions.move'),
      description: t('nodes:itemActions.moveDescription'),
      icon: 'location',
      symbol: 'mappin.and.ellipse',
      onPress: () => {
        close();
        onMove();
      },
    },
    {
      key: 'remind',
      label: t('nodes:itemActions.remind'),
      icon: 'bell',
      symbol: 'bell',
      onPress: () => {
        close();
        onRemind();
      },
    },
    {
      key: 'trash',
      label: t('nodes:itemActions.trash'),
      description: t('nodes:itemActions.trashDescription'),
      icon: 'delete',
      symbol: 'trash',
      destructive: true,
      pending: trashMutation.isPending,
      onPress: confirmTrash,
    },
  ];

  const itemMenu: NodeMenu = { items, open: () => setVisible(true) };

  return {
    itemMenu,
    itemActionsSheet: (
      <ActionSheet items={items} title={node.title} visible={visible} onClose={close} />
    ),
  };
}
