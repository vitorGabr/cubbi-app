import { apiClient } from '@/shared/services/api-client';

export async function deleteNodeImage(nodeId: string, imageId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}/images/${imageId}`);
}
