import type { CreateNodeInput, Node } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function createNode(input: CreateNodeInput): Promise<Node> {
  const response = await apiClient.post<Node>('/nodes', input);
  return response.data;
}
