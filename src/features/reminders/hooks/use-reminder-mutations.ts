import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { cancelReminder, createReminder, updateReminder } from '@/features/reminders/services/apis';
import type { ReminderInput } from '@/features/reminders/types/reminder.types';
import { track } from '@/shared/analytics/analytics';
import { haptics } from '@/shared/lib/haptics';

function invalidateReminders(queryClient: QueryClient, nodeId: string): Promise<void[]> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: reminderKeys.list(nodeId) }),
    queryClient.invalidateQueries({ queryKey: reminderKeys.upcoming() }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.bundle(nodeId) }),
  ]);
}

export function useCreateReminderMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ReminderInput) => createReminder(nodeId, input),

    onSuccess: () => {
      track('reminder_created');
      haptics.success();
      return invalidateReminders(queryClient, nodeId);
    },
    onError: haptics.error,
  });
}

type UpdateReminderVariables = {
  reminderId: string;
  input: ReminderInput;
};

export function useUpdateReminderMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reminderId, input }: UpdateReminderVariables) =>
      updateReminder(nodeId, reminderId, input),
    onSuccess: () => {
      haptics.success();
      return invalidateReminders(queryClient, nodeId);
    },
    onError: haptics.error,
  });
}

export function useCancelReminderMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reminderId: string) => cancelReminder(nodeId, reminderId),
    onSuccess: () => {
      haptics.success();
      return invalidateReminders(queryClient, nodeId);
    },
    onError: haptics.error,
  });
}
