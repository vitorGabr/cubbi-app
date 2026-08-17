import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import { apiClient } from '@/shared/services/api-client';

export async function getSubscription(): Promise<Subscription> {
  const response = await apiClient.get<Subscription>('/me/subscription');

  return response.data;
}
