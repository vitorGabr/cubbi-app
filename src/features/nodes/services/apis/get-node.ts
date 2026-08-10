import type { Node } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNode(nodeId: string): Promise<Node> {
  const response = await apiClient.get<Node>(`/nodes/${nodeId}`);
  return response.data;
}
