import type { CreateInventoryInput } from '@/features/inventories/types/inventory.types';
import type { Node } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Cria um node raiz — a única forma de criar um node sem pai. */
export async function createInventory(input: CreateInventoryInput): Promise<Node> {
  const response = await apiClient.post<Node>('/inventories', input);
  return response.data;
}
