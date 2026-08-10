import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNodeChildren(
  nodeId: string,
  options: { recursive?: boolean } = {},
): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>(`/nodes/${nodeId}/children`, {
    params: options.recursive ? { recursive: true } : undefined,
  });
  return response.data;
}
