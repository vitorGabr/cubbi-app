import type { NodeSearchResult } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** A busca é sempre escopada a um inventário (o node raiz da árvore). */
export async function searchNodes(
  inventoryId: string,
  query: string,
  options: { limit?: number; offset?: number } = {},
): Promise<NodeSearchResult> {
  const response = await apiClient.get<NodeSearchResult>(
    `/inventories/${inventoryId}/nodes/search`,
    {
      params: { q: query, ...options },
    },
  );
  return response.data;
}
