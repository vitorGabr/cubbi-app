import type { ReminderPreferences } from '@/features/reminders/types/reminder.types';
import { apiClient } from '@/shared/services/api-client';

export async function getReminderPreferences(): Promise<ReminderPreferences> {
  const response = await apiClient.get<ReminderPreferences>('/me/reminder-preferences');
  return response.data;
}
