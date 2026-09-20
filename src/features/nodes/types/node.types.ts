import type { NodeProperty } from '@/features/properties/types/property.types';
import type { Reminder } from '@/features/reminders/types/reminder.types';

export type NodeMetadata = {
  icon?: string;
} & Record<string, unknown>;

export type Node = {
  id: string;

  parentId: string | null;
  title: string;
  description: string | null;
  metadata: NodeMetadata;

  childrenCount: number;

  sortKey: string;

  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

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
  parentId: string | null;
  title: string;
  description?: string | null;
  metadata?: NodeMetadata;
};

export type NodeIconOption = {
  name: string;
  label: string;
};

export type SuggestNodeIconInput = {
  title: string;
  options: NodeIconOption[];
};

export type NodeIconSuggestion = {
  icon: string | null;
};

export type UpdateNodeInput = Partial<Pick<Node, 'title' | 'description' | 'metadata'>>;

export type MoveNodeInput = {
  parentId: string | null;

  afterId?: string | null;
};

export type NodePathItem = {
  id: string;
  title: string;
};

export type NodeMove = {
  id: string;
  fromParent: NodePathItem | null;
  toParent: NodePathItem | null;
  movedAt: string;
};

export type NodeImageMimeType = 'image/avif' | 'image/jpeg' | 'image/png' | 'image/webp';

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
};

export type NodeDetails = {
  node: Node;
  path: NodePathItem[];
  images: NodeImage[];
  properties: NodeProperty[];
  reminders: Reminder[];

  history: NodeMove[];
};
