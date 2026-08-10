import type { MoveNodeInput, Node } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function moveNode(nodeId: string, input: MoveNodeInput): Promise<Node> {
  const response = await apiClient.patch<Node>(`/nodes/${nodeId}/move`, input);
  return response.data;
}
