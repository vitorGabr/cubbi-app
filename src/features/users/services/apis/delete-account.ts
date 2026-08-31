import { apiClient } from '@/shared/services/api-client';

export async function deleteAccount(): Promise<void> {
  await apiClient.delete('/me', { data: { confirmation: 'EXCLUIR' } });
}
