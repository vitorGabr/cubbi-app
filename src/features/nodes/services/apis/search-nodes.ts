import type { NodeSearchResult } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

type SearchNodesOptions = {
  /** Restringe a busca à subárvore deste node; sem ele a busca varre tudo o que o usuário tem. */
  rootId?: string;
  limit?: number;
  offset?: number;
  signal?: AbortSignal;
};

export async function searchNodes(
  query: string,
  { rootId, limit, offset, signal }: SearchNodesOptions = {},
): Promise<NodeSearchResult> {
  const response = await apiClient.get<NodeSearchResult>('/nodes/search', {
    params: { q: query, rootId, limit, offset },
    signal,
  });
  return response.data;
}
