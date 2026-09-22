import { apiClient } from '@/shared/services/api-client';

export async function deleteAccount(confirmation: string): Promise<void> {
  await apiClient.delete('/me', { data: { confirmation } });
}
