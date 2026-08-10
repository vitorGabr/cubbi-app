import type { NodeImage } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNodeImages(nodeId: string): Promise<NodeImage[]> {
  const response = await apiClient.get<NodeImage[]>(`/nodes/${nodeId}/images`);
  return response.data;
}
