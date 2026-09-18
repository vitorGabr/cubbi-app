import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useTrashNodeMutation } from '@/features/nodes/hooks/use-trash-node-mutation';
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
  const [visible, setVisible] = useState(false);
  const trashMutation = useTrashNodeMutation(node.id, node.parentId);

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

  const items: ActionSheetItem[] = [
    {
      key: 'edit',
      label: 'Editar item',
      description: 'Nome, ícone e observação',
      icon: 'edit',
      symbol: 'pencil',
      onPress: () => {
        close();
        router.push(`/nodes/${node.id}/edit`);
      },
    },
    {
      key: 'photos',
      label: 'Gerenciar fotos',
      description:
        photoCount === 0
          ? 'Nenhuma foto ainda'
          : `${photoCount} ${photoCount === 1 ? 'foto' : 'fotos'} · capa e ordem`,
      icon: 'gallery',
      symbol: 'photo.on.rectangle',
      onPress: () => {
        close();
        onManagePhotos();
      },
    },
    {
      key: 'move',
      label: 'Mudou de lugar',
      description: 'Escolher outro ambiente',
      icon: 'location',
      symbol: 'mappin.and.ellipse',
      onPress: () => {
        close();
        onMove();
      },
    },
    {
      key: 'remind',
      label: 'Lembrar deste item',
      icon: 'bell',
      symbol: 'bell',
      onPress: () => {
        close();
        onRemind();
      },
    },
    {
      key: 'trash',
      label: 'Excluir item',
      description: 'Vai para a lixeira',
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
