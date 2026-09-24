import { useQuery } from '@tanstack/react-query';

import {
  nodeRemindersQueryOptions,
  reminderPreferencesQueryOptions,
  upcomingRemindersQueryOptions,
} from '@/features/reminders/hooks/reminder.query-options';
import type { Reminder } from '@/features/reminders/types/reminder.types';

export function useNodeRemindersQuery(nodeId: string) {
  return useQuery(nodeRemindersQueryOptions(nodeId));
}

export function useActiveNodeRemindersQuery(nodeId: string) {
  return useQuery({ ...nodeRemindersQueryOptions(nodeId), select: activeReminders });
}

function activeReminders(reminders: Reminder[]): Reminder[] {
  return reminders.filter((reminder) => reminder.status === 'active');
}

export function useUpcomingRemindersQuery() {
  return useQuery(upcomingRemindersQueryOptions());
}

export function useReminderPreferencesQuery() {
  return useQuery(reminderPreferencesQueryOptions());
}
