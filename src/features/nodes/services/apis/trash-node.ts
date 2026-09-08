import { apiClient } from '@/shared/services/api-client';

export async function trashNode(nodeId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}`);
}
