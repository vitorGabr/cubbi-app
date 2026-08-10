import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Nodes raiz do usuário autenticado. */
export async function getInventories(): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/inventories');
  return response.data;
}
