import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useTrashNodeItemMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { ActionSheet, type ActionSheetItem } from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

/**
 * Menu de "segurar para ver opções" das listagens de nodes. Devolve o gatilho
 * para o `onLongPress` do card e o elemento do sheet, que a tela renderiza no
 * fim da árvore (fora da `FlatList`, para não remontar a cada scroll).
 */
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

  const items: ActionSheetItem[] = node
    ? [
        {
          key: 'open',
          label: 'Abrir',
          icon: 'chevron-right',
          onPress: () => {
            close();
            router.push(`/nodes/${node.id}`);
          },
        },
        {
          key: 'edit',
          label: 'Editar',
          description: 'Mudar nome, descrição e foto',
          icon: 'edit',
          onPress: () => {
            close();
            router.push(`/nodes/${node.id}/edit`);
          },
        },
        {
          key: 'move',
          label: 'Mover para outro local',
          icon: 'move',
          onPress: () => {
            close();
            router.push(`/nodes/${node.id}/move`);
          },
        },
        {
          key: 'trash',
          label: 'Excluir',
          description: 'Vai para a lixeira',
          icon: 'delete',
          destructive: true,
          pending: trashMutation.isPending,
          onPress: () => confirmTrash(node),
        },
      ]
    : [];

  return {
    openNodeActions: setNode,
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
