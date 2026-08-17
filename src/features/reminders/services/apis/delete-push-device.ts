import { apiClient } from '@/shared/services/api-client';

export async function deletePushDevice(deviceId: string): Promise<void> {
  await apiClient.delete(`/me/push-devices/${deviceId}`);
}
