import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useTrashNodeItemMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import {
  ActionSheet,
  type ActionSheetItem,
  type NodeMenu,
} from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

type EnvironmentActionsOptions = {
  onTrashed?: (node: NodeListItem) => void;
};

export function useEnvironmentActions({ onTrashed }: EnvironmentActionsOptions = {}) {
  const { t } = useTranslation(['nodes', 'common']);
  const [node, setNode] = useState<NodeListItem | null>(null);
  const trashMutation = useTrashNodeItemMutation();

  function close(): void {
    setNode(null);
  }

  function confirmTrash(target: NodeListItem): void {
    Alert.alert(
      t('nodes:environments.actions.confirmTitle'),
      t('nodes:environments.actions.confirmBody', { title: target.title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('common:delete'),
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync(target)
              .then(() => {
                close();
                onTrashed?.(target);
              })
              .catch((error: unknown) =>
                Alert.alert(t('nodes:environments.actions.trashFailed'), getApiErrorMessage(error)),
              );
          },
        },
      ],
    );
  }

  function itemsOf(target: NodeListItem): ActionSheetItem[] {
    return [
      {
        key: 'edit',
        label: t('nodes:environments.actions.edit'),
        description: t('nodes:environments.actions.editDescription'),
        icon: 'edit',
        icon3D: 'lapis',
        symbol: 'pencil',
        onPress: () => {
          close();
          router.push(`/environments/${target.id}/edit`);
        },
      },
      {
        key: 'trash',
        label: t('nodes:environments.actions.trash'),
        description: t('nodes:environments.actions.trashDescription'),
        icon: 'delete',
        icon3D: 'lixeira',
        symbol: 'trash',
        destructive: true,
        pending: trashMutation.isPending,
        onPress: () => confirmTrash(target),
      },
    ];
  }

  const items = node ? itemsOf(node) : [];

  return {
    environmentMenu: (target: NodeListItem): NodeMenu => ({
      items: itemsOf(target),
      open: () => setNode(target),
    }),
    environmentActionsSheet: (
      <ActionSheet items={items} title={node?.title} visible={node !== null} onClose={close} />
    ),
  };
}
