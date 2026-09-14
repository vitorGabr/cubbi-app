import { describe, expect, it } from 'bun:test';

import {
  addNewPhotos,
  makeCover,
  movePhoto,
  photosFromImages,
  removePhoto,
  type DraftPhoto,
} from '@/features/nodes/services/photo-draft';
import type { NodeImage } from '@/features/nodes/types/node.types';

function image(id: string, position: number): NodeImage {
  return {
    id,
    nodeId: 'node-1',
    mimeType: 'image/jpeg',
    sizeBytes: 1_024,
    position,
    url: `https://example.com/${id}.jpg`,
    urlExpiresAt: '2026-09-13T13:00:00.000Z',
    createdAt: '2026-09-13T12:00:00.000Z',
  };
}

function file(name: string) {
  return { uri: `file:///${name}.jpg`, mimeType: 'image/jpeg' };
}

function describePhotos(photos: DraftPhoto[]): string[] {
  return photos.map((photo) => (photo.source === 'saved' ? photo.image.id : photo.file.uri));
}

describe('rascunho de fotos', () => {
  it('adiciona as fotos novas no fim sem passar do limite do plano', () => {
    const result = addNewPhotos(
      photosFromImages([image('capa', 0)]),
      [file('a'), file('b'), file('c')],
      2,
    );

    expect(describePhotos(result.photos)).toEqual(['capa', 'file:///a.jpg']);
    expect(result.skipped).toBe(2);
  });

  it('torna capa a foto tocada e mantém as outras na ordem em que estavam', () => {
    const photos = photosFromImages([image('a', 0), image('b', 1), image('c', 2)]);

    expect(describePhotos(makeCover(photos, 'c'))).toEqual(['c', 'a', 'b']);
  });

  it('leva a foto arrastada para a posição onde ela foi solta', () => {
    const photos = photosFromImages([image('a', 0), image('b', 1), image('c', 2), image('d', 3)]);

    expect(describePhotos(movePhoto(photos, 0, 2))).toEqual(['b', 'c', 'a', 'd']);
    expect(describePhotos(movePhoto(photos, 3, 1))).toEqual(['a', 'd', 'b', 'c']);
  });

  it('remover a capa passa a vez para a próxima foto', () => {
    const photos = photosFromImages([image('a', 0), image('b', 1), image('c', 2)]);

    expect(describePhotos(removePhoto(photos, 'a'))).toEqual(['b', 'c']);
  });
});
