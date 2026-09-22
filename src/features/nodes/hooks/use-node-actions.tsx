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

export function useNodeActions() {
  const { t } = useTranslation(['nodes', 'common']);
  const [node, setNode] = useState<NodeListItem | null>(null);
  const trashMutation = useTrashNodeItemMutation();

  function close(): void {
    setNode(null);
  }

  function confirmTrash(target: NodeListItem): void {
    Alert.alert(
      t('nodes:nodeActions.confirmTitle'),
      t('nodes:nodeActions.confirmBody', { title: target.title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('nodes:nodeActions.move'),
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync(target)
              .then(close)
              .catch((error: unknown) =>
                Alert.alert(t('nodes:nodeActions.trashFailed'), getApiErrorMessage(error)),
              );
          },
        },
      ],
    );
  }

  function itemsOf(target: NodeListItem): ActionSheetItem[] {
    return [
      {
        key: 'open',
        label: t('nodes:nodeActions.open'),
        icon: 'chevron-right',
        symbol: 'arrow.up.right.square',
        onPress: () => {
          close();
          router.push(`/nodes/${target.id}`);
        },
      },
      {
        key: 'edit',
        label: t('nodes:nodeActions.edit'),
        description: t('nodes:nodeActions.editDescription'),
        icon: 'edit',
        symbol: 'pencil',
        onPress: () => {
          close();
          router.push(`/nodes/${target.id}/edit`);
        },
      },
      {
        key: 'trash',
        label: t('nodes:nodeActions.trash'),
        description: t('nodes:nodeActions.trashDescription'),
        icon: 'delete',
        symbol: 'trash',
        destructive: true,
        pending: trashMutation.isPending,
        onPress: () => confirmTrash(target),
      },
    ];
  }

  const items = node ? itemsOf(node) : [];

  return {
    nodeMenu: (target: NodeListItem): NodeMenu => ({
      items: itemsOf(target),
      open: () => setNode(target),
    }),
    nodeActionsSheet: (
      <ActionSheet
        items={items}
        subtitle={node?.description ?? undefined}
        title={node?.title}
        visible={node !== null}
        onClose={close}
      />
    ),
  };
}
