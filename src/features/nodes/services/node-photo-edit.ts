import type { LocalNodeImage, NodeImage } from '@/features/nodes/types/node.types';

export type NodePhotoDraft = LocalNodeImage | null | undefined;

export type NodePhotoEdit = {
  preview: LocalNodeImage | undefined;
  upload: LocalNodeImage | undefined;
  removeImageIds: string[];
};

export function resolveNodePhotoEdit(images: NodeImage[], draft: NodePhotoDraft): NodePhotoEdit {
  if (draft === undefined) {
    const currentImage = images[0];

    return {
      preview: currentImage ? { uri: currentImage.url } : undefined,
      upload: undefined,
      removeImageIds: [],
    };
  }

  if (draft !== null) {
    return {
      preview: draft,
      upload: draft,
      // Versões anteriores enviavam toda foto na posição zero. Remover o empate
      // evita que uma dessas imagens antigas continue vencendo como miniatura.
      removeImageIds: primaryImageIds(images),
    };
  }

  return {
    preview: undefined,
    upload: undefined,
    removeImageIds: primaryImageIds(images),
  };
}

export function settleNodePhotoImages(
  images: NodeImage[],
  uploadedImage: NodeImage | undefined,
  removedImageIds: string[],
): NodeImage[] {
  const removedIds = new Set(removedImageIds);
  const remainingImages = images.filter((image) => !removedIds.has(image.id));
  return uploadedImage ? [uploadedImage, ...remainingImages] : remainingImages;
}

function primaryImageIds(images: NodeImage[]): string[] {
  const primaryPosition = Math.min(...images.map((image) => image.position));
  return images.filter((image) => image.position === primaryPosition).map((image) => image.id);
}
