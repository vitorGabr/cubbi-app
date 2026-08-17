import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNodeChildren(nodeId: string): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>(`/nodes/${nodeId}/children`);
  return response.data;
}
