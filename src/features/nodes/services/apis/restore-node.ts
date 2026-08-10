import type { Node } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Restaura o node e tudo o que foi para a lixeira junto com ele. */
export async function restoreNode(nodeId: string): Promise<Node> {
  const response = await apiClient.post<Node>(`/nodes/${nodeId}/restore`);
  return response.data;
}
