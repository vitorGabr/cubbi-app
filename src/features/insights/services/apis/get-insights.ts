import type { InventoryInsights } from '@/features/insights/types/insights.types';
import { apiClient } from '@/shared/services/api-client';

export async function getInsights(): Promise<InventoryInsights> {
  const response = await apiClient.get<InventoryInsights>('/insights');
  return response.data;
}
