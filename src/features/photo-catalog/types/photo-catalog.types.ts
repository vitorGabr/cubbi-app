import type { ItemIconName } from '@/features/nodes/services/item-icon';
import type { NodeImageMimeType } from '@/features/nodes/types/node.types';

export type PhotoItem = {
  title: string;
  quantity: number;
  brand: string | null;
  color: string | null;
};

export type PhotoItemToSave = PhotoItem & {
  icon: ItemIconName | null;
};

export type PhotoItemDraft = PhotoItem & {
  icon: ItemIconName;
  key: string;
  selected: boolean;
};

export type PhotoScanUpload = {
  scanId: string;
  uploadUrl: string;
  method: 'PUT';
  headers: { 'Content-Type': NodeImageMimeType };
  expiresAt: string;
};

export type PhotoSuggestions = {
  items: PhotoItem[];
};

export type PhotoCatalogPlace = {
  id: string;
  title: string;
  parentId: string | null;
};
