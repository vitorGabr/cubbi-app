import type { NodeSearchResult } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

type SearchNodesOptions = {
  rootId?: string;
  signal?: AbortSignal;
};

export async function searchNodes(
  query: string,
  { rootId, signal }: SearchNodesOptions = {},
): Promise<NodeSearchResult> {
  const response = await apiClient.get<NodeSearchResult>('/nodes/search', {
    params: { q: query, rootId },
    signal,
  });
  return response.data;
}
