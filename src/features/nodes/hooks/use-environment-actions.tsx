import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useDeleteNodeMutation } from '@/features/nodes/hooks/use-delete-node-mutation';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import {
  ActionSheet,
  type ActionSheetItem,
  type NodeMenu,
} from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

type EnvironmentActionsOptions = {
  onDeleted?: (node: NodeListItem) => void;
};

export function useEnvironmentActions({ onDeleted }: EnvironmentActionsOptions = {}) {
  const { t } = useTranslation(['nodes', 'common']);
  const [node, setNode] = useState<NodeListItem | null>(null);
  const deleteMutation = useDeleteNodeMutation();

  function close(): void {
    setNode(null);
  }

  function confirmDelete(target: NodeListItem): void {
    Alert.alert(
      t('nodes:environments.actions.confirmTitle'),
      t('nodes:environments.actions.confirmBody', { title: target.title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('common:delete'),
          style: 'destructive',
          onPress: () => {
            close();
            void deleteMutation
              .mutateAsync(target)
              .then(() => onDeleted?.(target))
              .catch((error: unknown) =>
                Alert.alert(
                  t('nodes:environments.actions.deleteFailed'),
                  getApiErrorMessage(error),
                ),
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
        symbol: 'pencil',
        onPress: () => {
          close();
          router.push(`/environments/${target.id}/edit`);
        },
      },
      {
        key: 'delete',
        label: t('nodes:environments.actions.delete'),
        description: t('nodes:environments.actions.deleteDescription'),
        icon: 'delete',
        symbol: 'trash',
        destructive: true,
        pending: deleteMutation.isPending,
        onPress: () => confirmDelete(target),
      },
    ];
  }

  const items = node ? itemsOf(node) : [];

  return {
    deletingEnvironmentId: deleteMutation.isPending ? deleteMutation.variables.id : undefined,
    environmentMenu: (target: NodeListItem): NodeMenu => ({
      items: itemsOf(target),
      open: () => setNode(target),
    }),
    environmentActionsSheet: (
      <ActionSheet items={items} title={node?.title} visible={node !== null} onClose={close} />
    ),
  };
}
