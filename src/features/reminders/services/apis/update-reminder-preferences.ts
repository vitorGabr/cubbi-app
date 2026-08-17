import type {
  ReminderPreferences,
  UpdateReminderPreferencesInput,
} from '@/features/reminders/types/reminder.types';
import { apiClient } from '@/shared/services/api-client';

export async function updateReminderPreferences(
  input: UpdateReminderPreferencesInput,
): Promise<ReminderPreferences> {
  const response = await apiClient.patch<ReminderPreferences>('/me/reminder-preferences', input);
  return response.data;
}
