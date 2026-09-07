import type { AppVersionResponse } from '@/features/app-update/types/app-update.types';
import { apiClient } from '@/shared/services/api-client';

export async function getAppVersion(): Promise<AppVersionResponse> {
  const response = await apiClient.get<AppVersionResponse>('/app/version');
  return response.data;
}
