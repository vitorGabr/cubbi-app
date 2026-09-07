import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useDeleteNodeImageMutation } from '@/features/nodes/hooks/use-node-image-mutations';
import { useTrashNodeMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
import type { Node, NodeImage } from '@/features/nodes/types/node.types';
import { ActionSheet, type ActionSheetItem } from '@/shared/components/ui/action-sheet';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ItemActionsOptions = {
  node: Node;
  photo?: NodeImage;
  onMove: () => void;
  onRemind: () => void;
};

/** Menu ⋮ do detalhe do item: editar, mudar de lugar, lembrete, excluir foto e excluir item. */
export function useItemActions({ node, photo, onMove, onRemind }: ItemActionsOptions) {
  const [visible, setVisible] = useState(false);
  const trashMutation = useTrashNodeMutation(node.id, node.parentId);
  const deleteImageMutation = useDeleteNodeImageMutation(node.id, node.parentId);

  function close(): void {
    setVisible(false);
  }

  function confirmTrash(): void {
    Alert.alert(
      'Excluir item?',
      `“${node.title}” vai para a lixeira. Você pode restaurar depois.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            void trashMutation
              .mutateAsync()
              .then(() => {
                close();
                router.back();
              })
              .catch((error: unknown) =>
                Alert.alert('Não foi possível excluir', getApiErrorMessage(error)),
              );
          },
        },
      ],
    );
  }

  function confirmDeletePhoto(image: NodeImage): void {
    Alert.alert('Excluir foto?', 'A foto será removida permanentemente.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void deleteImageMutation
            .mutateAsync(image.id)
            .then(close)
            .catch((error: unknown) =>
              Alert.alert('Não foi possível excluir', getApiErrorMessage(error)),
            );
        },
      },
    ]);
  }

  const items: ActionSheetItem[] = [
    {
      key: 'edit',
      label: 'Editar item',
      description: 'Nome, foto e observação',
      icon: 'edit',
      onPress: () => {
        close();
        router.push(`/nodes/${node.id}/edit`);
      },
    },
    {
      key: 'move',
      label: 'Mudou de lugar',
      description: 'Escolher outro ambiente',
      icon: 'location',
      onPress: () => {
        close();
        onMove();
      },
    },
    {
      key: 'remind',
      label: 'Lembrar deste item',
      icon: 'bell',
      onPress: () => {
        close();
        onRemind();
      },
    },
    ...(photo
      ? [
          {
            key: 'photo',
            label: 'Excluir foto',
            icon: 'gallery' as const,
            pending: deleteImageMutation.isPending,
            onPress: () => confirmDeletePhoto(photo),
          },
        ]
      : []),
    {
      key: 'trash',
      label: 'Excluir item',
      description: 'Vai para a lixeira',
      icon: 'delete',
      destructive: true,
      pending: trashMutation.isPending,
      onPress: confirmTrash,
    },
  ];

  return {
    openItemActions: () => setVisible(true),
    itemActionsSheet: (
      <ActionSheet items={items} title={node.title} visible={visible} onClose={close} />
    ),
  };
}
