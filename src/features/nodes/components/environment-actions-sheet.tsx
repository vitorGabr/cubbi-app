import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useTrashNodeItemMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { ActionSheet, type ActionSheetItem } from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

type EnvironmentActionsOptions = {
  /** Chamado depois de excluir, para a tela de detalhe sair de um node que não existe mais. */
  onTrashed?: (node: NodeListItem) => void;
};

/** Menu ⋮ de um ambiente: editar ou mandar para a lixeira. */
export function useEnvironmentActions({ onTrashed }: EnvironmentActionsOptions = {}) {
  const [node, setNode] = useState<NodeListItem | null>(null);
  const trashMutation = useTrashNodeItemMutation();

  function close(): void {
    setNode(null);
  }

  function confirmTrash(target: NodeListItem): void {
    Alert.alert(
      'Excluir ambiente?',
      `“${target.title}” e os itens guardados nele vão para a lixeira. Você pode restaurar depois.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync(target)
              .then(() => {
                close();
                onTrashed?.(target);
              })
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
          key: 'edit',
          label: 'Editar ambiente',
          description: 'Mudar nome e ícone',
          icon: 'edit',
          icon3D: 'lapis',
          onPress: () => {
            close();
            router.push(`/environments/${node.id}/edit`);
          },
        },
        {
          key: 'trash',
          label: 'Excluir',
          description: 'Vai para a lixeira com tudo que está dentro',
          icon: 'delete',
          icon3D: 'lixeira',
          destructive: true,
          pending: trashMutation.isPending,
          onPress: () => confirmTrash(node),
        },
      ]
    : [];

  return {
    openEnvironmentActions: setNode,
    environmentActionsSheet: (
      <ActionSheet items={items} title={node?.title} visible={node !== null} onClose={close} />
    ),
  };
}
