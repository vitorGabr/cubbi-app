import type { NodeDetails } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNodeDetails(nodeId: string): Promise<NodeDetails> {
  const response = await apiClient.get<NodeDetails>(`/nodes/${nodeId}/details`);
  return response.data;
}
