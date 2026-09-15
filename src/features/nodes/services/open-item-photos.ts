import { router } from 'expo-router';

import { photosFromImages } from '@/features/nodes/services/photo-draft';
import { startPhotoSession } from '@/features/nodes/services/photo-session';
import type { Node, NodeImage } from '@/features/nodes/types/node.types';

/** Abre a câmera ou "Fotos do item" para um item já salvo; a tela aberta grava tudo ao confirmar. */
export function openItemPhotos(
  screen: 'camera' | 'manage',
  node: Pick<Node, 'id' | 'parentId' | 'title'>,
  images: NodeImage[],
): void {
  const session = startPhotoSession({
    nodeId: node.id,
    parentId: node.parentId,
    title: node.title,
    savedImages: images,
    photos: photosFromImages(images),
  });

  router.push({
    pathname: screen === 'camera' ? '/photos/camera' : '/photos/manage',
    params: { session, mode: 'commit' },
  });
}
