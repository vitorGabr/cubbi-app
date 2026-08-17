import { apiClient } from '@/shared/services/api-client';

/** 204: o lembrete vira `cancelled` no servidor, não é apagado. */
export async function cancelReminder(nodeId: string, reminderId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}/reminders/${reminderId}`);
}
