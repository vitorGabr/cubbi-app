import type { Reminder } from '@/features/reminders/types/reminder.types';
import { apiClient } from '@/shared/services/api-client';

export async function getUpcomingReminders(limit: number): Promise<Reminder[]> {
  const response = await apiClient.get<Reminder[]>('/reminders', { params: { limit } });
  return response.data;
}
