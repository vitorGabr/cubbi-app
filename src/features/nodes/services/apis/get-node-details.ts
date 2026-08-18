import type { NodeDetails } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Node, caminho, fotos e lembretes num round-trip só; filhos continuam à parte. */
export async function getNodeDetails(nodeId: string): Promise<NodeDetails> {
  const response = await apiClient.get<NodeDetails>(`/nodes/${nodeId}/details`);
  return response.data;
}
