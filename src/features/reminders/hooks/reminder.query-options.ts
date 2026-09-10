import { queryOptions } from '@tanstack/react-query';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { getNodeReminders, getReminderPreferences } from '@/features/reminders/services/apis';

export function nodeRemindersQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: reminderKeys.list(id),
    queryFn: () => getNodeReminders(id),
    enabled: id.length > 0,

    staleTime: 5 * 60_000,
  });
}

export function reminderPreferencesQueryOptions() {
  return queryOptions({
    queryKey: reminderKeys.preferences(),
    queryFn: () => getReminderPreferences(),

    staleTime: 10 * 60_000,
  });
}
