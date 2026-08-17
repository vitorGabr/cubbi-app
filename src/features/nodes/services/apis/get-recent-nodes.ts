import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Guardado recentemente: `createdAt` desc, sem arquivados. O servidor aceita `limit` de 1 a 100. */
export async function getRecentNodes(limit: number): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/nodes/recent', { params: { limit } });
  return response.data;
}
