import { apiClient } from '@/shared/services/api-client';

/** Exclusão definitiva: só vale para nodes que já estão na lixeira. */
export async function purgeNode(nodeId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}/purge`);
}
