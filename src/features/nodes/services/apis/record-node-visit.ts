import { apiClient } from '@/shared/services/api-client';

/** Registra uma abertura do node (204). É o que alimenta `GET /nodes/most-visited`. */
export async function recordNodeVisit(nodeId: string): Promise<void> {
  await apiClient.post(`/nodes/${nodeId}/visits`);
}
