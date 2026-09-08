import type { NodePathItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNodePath(nodeId: string): Promise<NodePathItem[]> {
  const response = await apiClient.get<NodePathItem[]>(`/nodes/${nodeId}/path`);
  return response.data;
}
