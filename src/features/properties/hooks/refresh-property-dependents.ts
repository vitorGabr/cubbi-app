import type { QueryClient } from '@tanstack/react-query';

import { insightsKeys } from '@/features/insights/hooks/insights.keys';
import type { PropertyKind } from '@/features/properties/types/property.types';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';

const REMINDER_KINDS: readonly PropertyKind[] = ['warranty', 'expiry'];

export function schedulesReminder(kind: PropertyKind): boolean {
  return REMINDER_KINDS.includes(kind);
}

export function refreshPropertyDependents(
  queryClient: QueryClient,
  nodeId: string,
  kinds: readonly PropertyKind[],
): Promise<void[]> {
  const reminders = kinds.some(schedulesReminder)
    ? [
        queryClient.invalidateQueries({ queryKey: reminderKeys.list(nodeId) }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.upcoming() }),
      ]
    : [];

  return Promise.all([queryClient.invalidateQueries({ queryKey: insightsKeys.all }), ...reminders]);
}
