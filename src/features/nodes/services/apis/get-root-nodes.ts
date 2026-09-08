import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getRootNodes(
  options: { onlyFolders?: boolean } = {},
): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/nodes/roots', {
    params: options.onlyFolders ? { onlyFolders: true } : undefined,
  });
  return response.data;
}
