import { apiClient } from '@/shared/services/api-client';

export async function cancelReminder(nodeId: string, reminderId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}/reminders/${reminderId}`);
}
