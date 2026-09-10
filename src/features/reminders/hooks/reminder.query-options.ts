import { queryOptions } from '@tanstack/react-query';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import {
  getNodeReminders,
  getReminderPreferences,
  getUpcomingReminders,
} from '@/features/reminders/services/apis';

export const UPCOMING_REMINDERS_LIMIT = 5;

export function nodeRemindersQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: reminderKeys.list(id),
    queryFn: () => getNodeReminders(id),
    enabled: id.length > 0,

    staleTime: 5 * 60_000,
  });
}

export function upcomingRemindersQueryOptions() {
  return queryOptions({
    queryKey: reminderKeys.upcoming(),
    queryFn: () => getUpcomingReminders(UPCOMING_REMINDERS_LIMIT),

    staleTime: 60_000,
  });
}

export function reminderPreferencesQueryOptions() {
  return queryOptions({
    queryKey: reminderKeys.preferences(),
    queryFn: () => getReminderPreferences(),

    staleTime: 10 * 60_000,
  });
}
