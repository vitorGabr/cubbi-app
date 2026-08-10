import type { User } from '@/features/users/types/user.types';
import { apiClient } from '@/shared/services/api-client';

export async function getMe(): Promise<User> {
  const response = await apiClient.get<User>('/me');
  return response.data;
}
