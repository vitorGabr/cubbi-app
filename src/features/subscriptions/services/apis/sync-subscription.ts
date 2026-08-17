import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import { apiClient } from '@/shared/services/api-client';

export async function syncSubscription(): Promise<Subscription> {
  const response = await apiClient.post<Subscription>('/me/subscription/sync');

  return response.data;
}
