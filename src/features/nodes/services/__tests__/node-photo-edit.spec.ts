import { describe, expect, it } from 'bun:test';

import {
  resolveNodePhotoEdit,
  settleNodePhotoImages,
} from '@/features/nodes/services/node-photo-edit';
import type { NodeImage } from '@/features/nodes/types/node.types';

function image(id: string, position = 0): NodeImage {
  return {
    id,
    nodeId: 'node-1',
    mimeType: 'image/jpeg',
    sizeBytes: 1_024,
    position,
    url: `https://example.com/${id}.jpg`,
    urlExpiresAt: '2026-09-03T13:00:00.000Z',
    createdAt: '2026-09-03T12:00:00.000Z',
  };
}

describe('resolveNodePhotoEdit', () => {
  it('mantém a foto atual visível enquanto o usuário não a altera', () => {
    expect(resolveNodePhotoEdit([image('foto-atual')], undefined)).toEqual({
      preview: { uri: 'https://example.com/foto-atual.jpg' },
      upload: undefined,
      removeImageIds: [],
    });
  });

  it('mostra a nova foto e substitui todas as imagens empatadas como principais', () => {
    const selectedImage = { uri: 'file:///nova-foto.jpg', mimeType: 'image/jpeg' };

    expect(
      resolveNodePhotoEdit(
        [image('principal-antiga'), image('principal-duplicada'), image('secundaria', 1)],
        selectedImage,
      ),
    ).toEqual({
      preview: selectedImage,
      upload: selectedImage,
      removeImageIds: ['principal-antiga', 'principal-duplicada'],
    });
  });

  it('remove as imagens principais quando o usuário limpa o campo de foto', () => {
    expect(
      resolveNodePhotoEdit(
        [image('principal-antiga'), image('principal-duplicada'), image('secundaria', 1)],
        null,
      ),
    ).toEqual({
      preview: undefined,
      upload: undefined,
      removeImageIds: ['principal-antiga', 'principal-duplicada'],
    });
  });
});

describe('settleNodePhotoImages', () => {
  it('coloca a primeira foto adicionada em um item vazio no cache', () => {
    const uploadedImage = image('nova-foto');

    expect(settleNodePhotoImages([], uploadedImage, [])).toEqual([uploadedImage]);
  });
});
