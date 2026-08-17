import type { Reminder } from '@/features/reminders/types/reminder.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNodeReminders(nodeId: string): Promise<Reminder[]> {
  const response = await apiClient.get<Reminder[]>(`/nodes/${nodeId}/reminders`);
  return response.data;
}
