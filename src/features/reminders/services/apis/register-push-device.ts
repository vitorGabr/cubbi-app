import type {
  PushDevice,
  RegisterPushDeviceInput,
} from '@/features/reminders/types/reminder.types';
import { apiClient } from '@/shared/services/api-client';

/** Idempotente no servidor: reenviar o mesmo token reativa o device existente. */
export async function registerPushDevice(input: RegisterPushDeviceInput): Promise<PushDevice> {
  const response = await apiClient.post<PushDevice>('/me/push-devices', input);
  return response.data;
}
