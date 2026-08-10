import type { User } from '@/features/users/types/user.types';
import { apiClient } from '@/shared/services/api-client';

export async function deleteAvatar(): Promise<User> {
  const response = await apiClient.delete<User>('/me/avatar');
  return response.data;
}
