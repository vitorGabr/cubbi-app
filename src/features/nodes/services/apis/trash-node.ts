import { apiClient } from '@/shared/services/api-client';

/** Exclusão reversível: leva junto tudo o que está guardado dentro do node. */
export async function trashNode(nodeId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}`);
}
