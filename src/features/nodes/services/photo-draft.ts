import type { LocalNodeImage, NodeImage } from '@/features/nodes/types/node.types';

export type DraftPhoto =
  | { key: string; source: 'saved'; image: NodeImage }
  | { key: string; source: 'new'; file: LocalNodeImage };

let newPhotoSequence = 0;

export function photosFromImages(images: NodeImage[]): DraftPhoto[] {
  return images.map((image) => ({ key: image.id, source: 'saved', image }));
}

export function addNewPhotos(
  photos: DraftPhoto[],
  files: LocalNodeImage[],
  limit: number,
): { photos: DraftPhoto[]; skipped: number } {
  const room = Math.max(limit - photos.length, 0);
  const accepted = files
    .slice(0, room)
    .map((file): DraftPhoto => ({ key: `new-${(newPhotoSequence += 1)}`, source: 'new', file }));

  return { photos: [...photos, ...accepted], skipped: files.length - accepted.length };
}

export function removePhoto(photos: DraftPhoto[], key: string): DraftPhoto[] {
  return photos.filter((photo) => photo.key !== key);
}

export function makeCover(photos: DraftPhoto[], key: string): DraftPhoto[] {
  const cover = photos.find((photo) => photo.key === key);

  return cover ? [cover, ...photos.filter((photo) => photo !== cover)] : photos;
}
