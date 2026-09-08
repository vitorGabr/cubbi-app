import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getTrashNodes(): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/nodes/trash');
  return response.data;
}
