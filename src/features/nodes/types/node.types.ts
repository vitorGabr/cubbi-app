import type { Reminder } from '@/features/reminders/types/reminder.types';

/** `icon` é o único campo com contrato; o restante é livre (`additionalProperties`). */
export type NodeMetadata = {
  icon?: string;
} & Record<string, unknown>;

/**
 * Unidade única da árvore: não existe `kind`/`isContainer`. Qualquer node pode
 * guardar outros nodes, então "pasta" e "item" são só leituras de
 * `childrenCount` na interface.
 */
export type Node = {
  id: string;
  /** `null` nos nodes do topo, que não ficam guardados dentro de nenhum outro. */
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

/**
 * Item do ranking de visitas. `visitCount` e `lastVisitedAt` só existem em
 * `GET /nodes/most-visited` — nas outras listas o mesmo node vem sem eles.
 */
export type MostVisitedNode = NodeListItem & {
  visitCount: number;
  lastVisitedAt: string;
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
  /** `null` cria o node no topo; a chave é obrigatória mesmo assim. */
  parentId: string | null;
  title: string;
  description?: string | null;
  metadata?: NodeMetadata;
};

export type UpdateNodeInput = Partial<Pick<Node, 'title' | 'description' | 'metadata'>>;

export type MoveNodeInput = {
  /** `null` promove o node ao topo da árvore. */
  parentId: string | null;
  /** Posiciona logo depois deste irmão; `null`/ausente joga para o começo. */
  afterId?: string | null;
};

export type NodePathItem = {
  id: string;
  title: string;
};

/** Entrada do histórico de movimentação. Pai `null` significa o topo da árvore. */
export type NodeMove = {
  id: string;
  fromParent: NodePathItem | null;
  toParent: NodePathItem | null;
  movedAt: string;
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

/**
 * Payload agregado de `GET /nodes/:nodeId/details`, usado só pela tela de
 * detalhe. Existe para trocar quatro round-trips por um: os filhos ficam de
 * fora de propósito, porque são a lista da tela e crescem sem limite.
 */
export type NodeDetails = {
  node: Node;
  path: NodePathItem[];
  images: NodeImage[];
  reminders: Reminder[];
  /** Mais recente primeiro. Vazio quando o item nunca mudou de lugar. */
  history: NodeMove[];
};
