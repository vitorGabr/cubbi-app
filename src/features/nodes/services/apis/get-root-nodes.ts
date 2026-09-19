import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getRootNodes(): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/nodes/roots');
  return response.data;
}
