/** `icon` é o único campo com contrato; o restante é livre (`additionalProperties`). */
export type NodeMetadata = {
  icon?: string;
} & Record<string, unknown>;

/**
 * Unidade única do inventário: não existe mais `kind`/`isContainer`. Qualquer
 * node pode guardar outros nodes, então "pasta" e "item" são só leituras de
 * `childrenCount` na interface.
 */
export type Node = {
  id: string;
  /** `null` só na raiz — nodes raiz são os inventários. */
  parentId: string | null;
  title: string;
  description: string | null;
  metadata: NodeMetadata;
  /** Quantidade de filhos diretos, calculada pela API. */
  childrenCount: number;
  /** Chave de ordenação manual dentro do nível; usada pelo `afterId` do move. */
  sortKey: string;
  /** Preenchido enquanto o node está na lixeira. */
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Item de listagem/busca. A API só devolve `thumbnailUrl` nas listas — no
 * detalhe as fotos vêm de `GET /nodes/:nodeId/images`.
 */
export type NodeListItem = Node & {
  thumbnailUrl: string | null;
};

export type NodeSearchResult = {
  data: NodeListItem[];
  meta: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type CreateNodeInput = {
  /** Obrigatório: todo node nasce dentro de outro (o inventário é a raiz). */
  parentId: string;
  title: string;
  description?: string | null;
  metadata?: NodeMetadata;
};

export type UpdateNodeInput = Partial<Pick<Node, 'title' | 'description' | 'metadata'>>;

export type MoveNodeInput = {
  /** `null` promove o node a raiz (vira um inventário). */
  parentId: string | null;
  /** Posiciona logo depois deste irmão; `null`/ausente joga para o começo. */
  afterId?: string | null;
};

export type NodePathItem = {
  id: string;
  title: string;
};

export const nodeImageMimeTypes = ['image/avif', 'image/jpeg', 'image/png', 'image/webp'] as const;

export type NodeImageMimeType = (typeof nodeImageMimeTypes)[number];

export type NodeImage = {
  id: string;
  nodeId: string;
  mimeType: NodeImageMimeType;
  sizeBytes: number;
  position: number;
  url: string;
  urlExpiresAt: string;
  createdAt: string;
};

export type NodeImageUpload = {
  imageId: string;
  uploadUrl: string;
  method: 'PUT';
  headers: {
    'Content-Type': NodeImageMimeType;
  };
  expiresAt: string;
};

export type LocalNodeImage = {
  uri: string;
  mimeType?: string;
};
