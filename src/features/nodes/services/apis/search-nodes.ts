import type { NodeSearchResult } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

type SearchNodesOptions = {
  limit?: number;
  offset?: number;
  signal?: AbortSignal;
};

/** A busca é sempre escopada a um inventário (o node raiz da árvore). */
export async function searchNodes(
  inventoryId: string,
  query: string,
  { limit, offset, signal }: SearchNodesOptions = {},
): Promise<NodeSearchResult> {
  const response = await apiClient.get<NodeSearchResult>(
    `/inventories/${inventoryId}/nodes/search`,
    {
      params: { q: query, limit, offset },
      signal,
    },
  );
  return response.data;
}
