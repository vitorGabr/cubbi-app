import type { MostVisitedNode } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Ranking de aberturas, mais visitado primeiro. O servidor aceita `limit` de 1 a 50. */
export async function getMostVisitedNodes(limit: number): Promise<MostVisitedNode[]> {
  const response = await apiClient.get<MostVisitedNode[]>('/nodes/most-visited', {
    params: { limit },
  });
  return response.data;
}
