import { useQuery } from '@tanstack/react-query';

import {
  nodeRemindersQueryOptions,
  reminderPreferencesQueryOptions,
} from '@/features/reminders/hooks/reminder.query-options';

export function useNodeRemindersQuery(nodeId: string | undefined) {
  return useQuery(nodeRemindersQueryOptions(nodeId));
}

export function useReminderPreferencesQuery() {
  return useQuery(reminderPreferencesQueryOptions());
}
