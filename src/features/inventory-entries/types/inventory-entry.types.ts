export const inventoryEntryKinds = ['item', 'location', 'folder'] as const;

export type InventoryEntryKind = (typeof inventoryEntryKinds)[number];

export type InventoryEntry = {
  id: string;
  inventoryId: string;
  parentId: string | null;
  kind: InventoryEntryKind;
  title: string;
  description: string | null;
  isContainer: boolean;
  metadata: Record<string, unknown>;
  /** Miniatura da primeira imagem, enviada junto da entry para evitar N+1 na listagem. */
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateInventoryEntryInput = {
  parentId?: string | null;
  kind: InventoryEntryKind;
  title: string;
  description?: string | null;
  isContainer: boolean;
  metadata?: Record<string, unknown>;
};

export type UpdateInventoryEntryInput = Partial<
  Pick<InventoryEntry, 'kind' | 'title' | 'description' | 'isContainer' | 'metadata'>
>;

export type InventoryEntryPathItem = {
  id: string;
  title: string;
};

export const entryImageMimeTypes = [
  'image/avif',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type EntryImageMimeType = (typeof entryImageMimeTypes)[number];

export type EntryImage = {
  id: string;
  entryId: string;
  mimeType: EntryImageMimeType;
  sizeBytes: number;
  position: number;
  url: string;
  urlExpiresAt: string;
  createdAt: string;
};

export type EntryImageUpload = {
  imageId: string;
  uploadUrl: string;
  method: 'PUT';
  headers: {
    'Content-Type': EntryImageMimeType;
  };
  expiresAt: string;
};

export type LocalEntryImage = {
  uri: string;
  mimeType?: string;
};
