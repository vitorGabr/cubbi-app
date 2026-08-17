import type { Reminder, ReminderInput } from '@/features/reminders/types/reminder.types';
import { apiClient } from '@/shared/services/api-client';

export async function createReminder(nodeId: string, input: ReminderInput): Promise<Reminder> {
  const response = await apiClient.post<Reminder>(`/nodes/${nodeId}/reminders`, input);
  return response.data;
}
