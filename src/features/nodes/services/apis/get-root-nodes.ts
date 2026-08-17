import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/**
 * Nodes sem pai — o topo da árvore do usuário. `onlyFolders` corta as raízes vazias: cuidado ao
 * ligar, porque um espaço recém-criado ainda não tem filhos e sumiria da lista.
 */
export async function getRootNodes(
  options: { onlyFolders?: boolean } = {},
): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/nodes/roots', {
    params: options.onlyFolders ? { onlyFolders: true } : undefined,
  });
  return response.data;
}
