import type { NodeListItem } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function getRecentNodes(limit: number): Promise<NodeListItem[]> {
  const response = await apiClient.get<NodeListItem[]>('/nodes/recent', { params: { limit } });
  return response.data;
}
