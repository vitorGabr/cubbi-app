import { apiClient } from '@/shared/services/api-client';

export async function purgeNode(nodeId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}/purge`);
}
