import { router } from 'expo-router';
import { useState } from 'react';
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
  const [node, setNode] = useState<NodeListItem | null>(null);
  const trashMutation = useTrashNodeItemMutation();

  function close(): void {
    setNode(null);
  }

  function confirmTrash(target: NodeListItem): void {
    Alert.alert(
      'Mover para a lixeira?',
      `“${target.title}” e tudo o que estiver guardado dentro vão junto. Você pode restaurar depois.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Mover',
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync(target)
              .then(close)
              .catch((error: unknown) =>
                Alert.alert('Não foi possível excluir', getApiErrorMessage(error)),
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
        label: 'Abrir',
        icon: 'chevron-right',
        symbol: 'arrow.up.right.square',
        onPress: () => {
          close();
          router.push(`/nodes/${target.id}`);
        },
      },
      {
        key: 'edit',
        label: 'Editar',
        description: 'Nome, ícone e observação',
        icon: 'edit',
        symbol: 'pencil',
        onPress: () => {
          close();
          router.push(`/nodes/${target.id}/edit`);
        },
      },
      {
        key: 'trash',
        label: 'Excluir',
        description: 'Vai para a lixeira',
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
