import type { Node, UpdateNodeInput } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function updateNode(nodeId: string, input: UpdateNodeInput): Promise<Node> {
  const response = await apiClient.patch<Node>(`/nodes/${nodeId}`, input);
  return response.data;
}
