import { describe, expect, it } from 'bun:test';

import { commitPhotos, type PhotoCommitApi } from '@/features/nodes/services/photo-commit';
import { ApiRequestError } from '@/shared/services/api-error';
import {
  addNewPhotos,
  makeCover,
  photosFromImages,
  type DraftPhoto,
} from '@/features/nodes/services/photo-draft';
import type { LocalNodeImage, NodeImage } from '@/features/nodes/types/node.types';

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

function fakeApi({
  failingUploads = [],
  deleteError,
  reorderError,
}: {
  failingUploads?: string[];
  deleteError?: Error;
  reorderError?: Error;
} = {}) {
  const calls: string[] = [];
  const failing = new Set(failingUploads);
  const uploads = { inFlight: 0, maxInFlight: 0 };
  const api: PhotoCommitApi = {
    deleteImage: (imageId) => {
      calls.push(`apaga ${imageId}`);
      return deleteError ? Promise.reject(deleteError) : Promise.resolve();
    },
    uploadImage: async (local: LocalNodeImage) => {
      calls.push(`envia ${local.uri}`);
      uploads.inFlight += 1;
      uploads.maxInFlight = Math.max(uploads.maxInFlight, uploads.inFlight);
      await new Promise((resolve) => setTimeout(resolve, 1));
      uploads.inFlight -= 1;
      if (failing.has(local.uri)) {
        throw new Error(`sem conexão para ${local.uri}`);
      }
      return image(`enviada-${local.uri}`, 0);
    },
    reorderImages: (imageIds) => {
      calls.push(`ordena ${imageIds.join(',')}`);
      return reorderError
        ? Promise.reject(reorderError)
        : Promise.resolve(imageIds.map((id, position) => image(id, position)));
    },
  };

  return { api, calls, uploads };
}

function file(name: string): LocalNodeImage {
  return { uri: `file:///${name}.jpg`, mimeType: 'image/jpeg' };
}

function withNewPhotos(photos: DraftPhoto[], names: string[]): DraftPhoto[] {
  return addNewPhotos(photos, names.map(file), 10).photos;
}

function describePhotos(photos: DraftPhoto[]): string[] {
  return photos.map((photo) =>
    photo.source === 'saved' ? photo.image.id : `nova ${photo.file.uri}`,
  );
}

describe('salvar as fotos de um item', () => {
  it('não chama a API quando nada mudou', async () => {
    const savedImages = [image('a', 0), image('b', 1)];
    const { api, calls } = fakeApi();

    const result = await commitPhotos({ savedImages, photos: photosFromImages(savedImages), api });

    expect(calls).toEqual([]);
    expect(result.failures).toEqual([]);
    expect(result.photos.map((photo) => photo.key)).toEqual(['a', 'b']);
  });

  it('apaga primeiro, depois envia as novas e grava a ordem final por último', async () => {
    const savedImages = [image('a', 0), image('b', 1), image('c', 2)];
    const draft = withNewPhotos(photosFromImages([image('a', 0), image('c', 2)]), ['x']);
    const photos = makeCover(draft, draft[2]?.key ?? '');
    const { api, calls } = fakeApi();

    const result = await commitPhotos({ savedImages, photos, api });

    expect(calls).toEqual(['apaga b', 'envia file:///x.jpg', 'ordena enviada-file:///x.jpg,a,c']);
    expect(result.failures).toEqual([]);
    expect(describePhotos(result.photos)).toEqual(['enviada-file:///x.jpg', 'a', 'c']);
  });

  it('grava só a nova ordem quando a pessoa apenas troca a capa', async () => {
    const savedImages = [image('a', 0), image('b', 1), image('c', 2)];
    const { api, calls } = fakeApi();

    await commitPhotos({
      savedImages,
      photos: makeCover(photosFromImages(savedImages), 'c'),
      api,
    });

    expect(calls).toEqual(['ordena c,a,b']);
  });

  it('envia no máximo três fotos ao mesmo tempo', async () => {
    const photos = withNewPhotos([], ['p1', 'p2', 'p3', 'p4', 'p5']);
    const { api, uploads } = fakeApi();

    const result = await commitPhotos({ savedImages: [], photos, api });

    expect(uploads.maxInFlight).toBe(3);
    expect(result.photos.every((photo) => photo.source === 'saved')).toBe(true);
  });

  it('avisa o progresso a cada foto enviada', async () => {
    const photos = withNewPhotos(photosFromImages([image('a', 0)]), ['p1', 'p2', 'p3']);
    const { api } = fakeApi();
    const progress: string[] = [];

    await commitPhotos({
      savedImages: [image('a', 0)],
      photos,
      api,
      onProgress: ({ done, total }) => progress.push(`${done} de ${total}`),
    });

    expect(progress).toEqual(['1 de 3', '2 de 3', '3 de 3']);
  });

  it('guarda a foto que falhou para tentar de novo sem reenviar as que já subiram', async () => {
    const draft = withNewPhotos(photosFromImages([image('a', 0)]), ['p1', 'p2', 'p3']);
    const photos = makeCover(draft, draft[2]?.key ?? '');
    const flaky = fakeApi({ failingUploads: ['file:///p2.jpg'] });

    const first = await commitPhotos({ savedImages: [image('a', 0)], photos, api: flaky.api });

    expect(first.failures.map((failure) => failure.key)).toEqual([draft[2]?.key]);
    expect(describePhotos(first.photos)).toEqual([
      'nova file:///p2.jpg',
      'a',
      'enviada-file:///p1.jpg',
      'enviada-file:///p3.jpg',
    ]);
    expect(flaky.calls.at(-1)).toBe('ordena a,enviada-file:///p1.jpg,enviada-file:///p3.jpg');
    expect(first.savedImages.map((saved) => saved.id)).toEqual([
      'a',
      'enviada-file:///p1.jpg',
      'enviada-file:///p3.jpg',
    ]);

    const stable = fakeApi();
    const retry = await commitPhotos({
      savedImages: first.savedImages,
      photos: first.photos,
      api: stable.api,
    });

    expect(stable.calls).toEqual([
      'envia file:///p2.jpg',
      'ordena enviada-file:///p2.jpg,a,enviada-file:///p1.jpg,enviada-file:///p3.jpg',
    ]);
    expect(retry.failures).toEqual([]);
  });

  it('considera apagada a foto que o servidor já não tem', async () => {
    const { api, calls } = fakeApi({
      deleteError: new ApiRequestError({
        statusCode: 404,
        code: 'node-image-not-found',
        message: 'Node image not found',
      }),
    });

    const result = await commitPhotos({
      savedImages: [image('a', 0), image('b', 1)],
      photos: withNewPhotos(photosFromImages([image('a', 0)]), ['x']),
      api,
    });

    expect(result.failures).toEqual([]);
    expect(calls).toEqual(['apaga b', 'envia file:///x.jpg', 'ordena a,enviada-file:///x.jpg']);
  });

  it('não envia fotos novas enquanto não conseguir apagar as removidas', async () => {
    const offline = new Error('sem conexão');
    const { api, calls } = fakeApi({ deleteError: offline });
    const photos = withNewPhotos(photosFromImages([image('a', 0)]), ['x']);

    const savedImages = [image('a', 0), image('b', 1)];
    const result = await commitPhotos({ savedImages, photos, api });

    expect(calls).toEqual(['apaga b']);
    expect(result.failures).toEqual([{ key: 'b', error: offline }]);
    expect(result.photos).toEqual(photos);
    expect(result.savedImages).toEqual(savedImages);
  });

  it('devolve as fotos já enviadas mesmo quando a ordem não é gravada', async () => {
    const mismatch = new Error('ordem desatualizada');
    const { api } = fakeApi({ reorderError: mismatch });

    const result = await commitPhotos({
      savedImages: [image('a', 0)],
      photos: withNewPhotos(photosFromImages([image('a', 0)]), ['x']),
      api,
    });

    expect(describePhotos(result.photos)).toEqual(['a', 'enviada-file:///x.jpg']);
    expect(result.failures).toEqual([{ key: null, error: mismatch }]);
  });
});
