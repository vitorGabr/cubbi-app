import type { Reminder, ReminderInput } from '@/features/reminders/types/reminder.types';
import { apiClient } from '@/shared/services/api-client';

export async function updateReminder(
  nodeId: string,
  reminderId: string,
  input: ReminderInput,
): Promise<Reminder> {
  const response = await apiClient.patch<Reminder>(
    `/nodes/${nodeId}/reminders/${reminderId}`,
    input,
  );
  return response.data;
}
