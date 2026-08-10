export const inventoryEntryKinds = ['item', 'location', 'folder'] as const;

export type InventoryEntryKind = (typeof inventoryEntryKinds)[number];

/** `icon` é o único campo com contrato; o restante é livre (`additionalProperties`). */
export type InventoryEntryMetadata = {
  icon?: string;
} & Record<string, unknown>;

export type InventoryEntry = {
  id: string;
  inventoryId: string;
  parentId: string | null;
  kind: InventoryEntryKind;
  title: string;
  description: string | null;
  isContainer: boolean;
  metadata: InventoryEntryMetadata;
  /** Quantidade de filhos diretos, calculada pela API. */
  childrenCount: number;
  createdAt: string;
  updatedAt: string;
};

/**
 * Item de listagem/busca. A API só devolve `thumbnailUrl` nas listas — no
 * detalhe as fotos vêm de `GET /entries/:id/images`.
 */
export type InventoryEntryListItem = InventoryEntry & {
  thumbnailUrl: string | null;
};

export type InventoryEntrySearchResult = {
  data: InventoryEntryListItem[];
  meta: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type CreateInventoryEntryInput = {
  parentId?: string | null;
  kind: InventoryEntryKind;
  title: string;
  description?: string | null;
  isContainer: boolean;
  metadata?: InventoryEntryMetadata;
};

export type UpdateInventoryEntryInput = Partial<
  Pick<InventoryEntry, 'kind' | 'title' | 'description' | 'isContainer' | 'metadata'>
>;

export type InventoryEntryPathItem = {
  id: string;
  title: string;
};

export const entryImageMimeTypes = ['image/avif', 'image/jpeg', 'image/png', 'image/webp'] as const;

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
