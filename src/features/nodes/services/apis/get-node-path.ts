import type { NodePathItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Caminho da raiz até o node, incluindo o próprio node no fim da lista. */
export async function getNodePath(nodeId: string): Promise<NodePathItem[]> {
  const response = await apiClient.get<NodePathItem[]>(`/nodes/${nodeId}/path`);
  return response.data;
}
