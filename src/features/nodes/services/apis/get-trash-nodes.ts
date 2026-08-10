import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

/** Só os nodes excluídos diretamente; o conteúdo deles não aparece na lista. */
export async function getTrashNodes(): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/nodes/trash');
  return response.data;
}
