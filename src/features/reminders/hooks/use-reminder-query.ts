import { useQuery } from '@tanstack/react-query';

import {
  nodeRemindersQueryOptions,
  reminderPreferencesQueryOptions,
  upcomingRemindersQueryOptions,
} from '@/features/reminders/hooks/reminder.query-options';

export function useNodeRemindersQuery(nodeId: string | undefined) {
  return useQuery(nodeRemindersQueryOptions(nodeId));
}

export function useUpcomingRemindersQuery() {
  return useQuery(upcomingRemindersQueryOptions());
}

export function useReminderPreferencesQuery() {
  return useQuery(reminderPreferencesQueryOptions());
}
