import type { NodeImage } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function reorderNodeImages(nodeId: string, imageIds: string[]): Promise<NodeImage[]> {
  const response = await apiClient.put<NodeImage[]>(`/nodes/${nodeId}/images/order`, { imageIds });
  return response.data;
}
