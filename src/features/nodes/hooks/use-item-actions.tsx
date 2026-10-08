import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useDeleteNodeMutation } from '@/features/nodes/hooks/use-delete-node-mutation';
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
  onLend: () => void;
};

export function useItemActions({
  node,
  photoCount,
  onManagePhotos,
  onMove,
  onRemind,
  onLend,
}: ItemActionsOptions) {
  const { t } = useTranslation(['nodes', 'common', 'loans']);
  const [visible, setVisible] = useState(false);
  const deleteMutation = useDeleteNodeMutation();

  function close(): void {
    setVisible(false);
  }

  function confirmDelete(): void {
    Alert.alert(
      t('nodes:itemActions.confirmTitle'),
      t('nodes:itemActions.confirmBody', { title: node.title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('common:delete'),
          style: 'destructive',
          onPress: () => {
            void deleteMutation
              .mutateAsync(node)
              .then(() => {
                close();
                router.back();
              })
              .catch((error: unknown) =>
                Alert.alert(t('nodes:itemActions.deleteFailed'), getApiErrorMessage(error)),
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
      key: 'send-location',
      label: t('nodes:itemActions.sendLocation'),
      description: t('nodes:itemActions.sendLocationDescription'),
      icon: 'location',
      symbol: 'paperplane',
      onPress: () => {
        close();
        router.push(`/nodes/${node.id}/share-location`);
      },
    },
    {
      key: 'lend',
      label: t('loans:node.menu'),
      description: t('loans:node.menuHint'),
      icon: 'person',
      symbol: 'person.crop.circle.badge.checkmark',
      onPress: () => {
        close();
        onLend();
      },
    },
    {
      key: 'delete',
      label: t('nodes:itemActions.delete'),
      description: t('nodes:itemActions.deleteDescription'),
      icon: 'delete',
      symbol: 'trash',
      destructive: true,
      pending: deleteMutation.isPending,
      onPress: confirmDelete,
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
