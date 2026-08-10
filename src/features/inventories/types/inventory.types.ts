import type { NodeMetadata } from '@/features/nodes/types/node.types';

/**
 * Um inventário é um node sem pai. Ler, editar e excluir usam os endpoints de
 * node (`/nodes/:nodeId`); só criar e listar têm rota própria.
 */
export type CreateInventoryInput = {
  title: string;
  description?: string | null;
  metadata?: NodeMetadata;
};
