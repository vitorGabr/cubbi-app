import { apiClient } from '@/shared/services/api-client';

export async function getAppVersion(): Promise<unknown> {
  const response = await apiClient.get<unknown>('/app/version');
  return response.data;
}
