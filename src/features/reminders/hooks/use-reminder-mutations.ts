import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { cancelReminder, createReminder, updateReminder } from '@/features/reminders/services/apis';
import type { ReminderInput } from '@/features/reminders/types/reminder.types';

function invalidateReminders(queryClient: QueryClient, nodeId: string): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: reminderKeys.list(nodeId) }),
    queryClient.invalidateQueries({ queryKey: reminderKeys.upcoming() }),
    // O bundle do nó também carrega os lembretes e re-semeia a lista acima.
    queryClient.invalidateQueries({ queryKey: nodeKeys.bundle(nodeId) }),
  ]).then(() => undefined);
}

export function useCreateReminderMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ReminderInput) => createReminder(nodeId, input),

    onSuccess: () => invalidateReminders(queryClient, nodeId),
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
    onSuccess: () => invalidateReminders(queryClient, nodeId),
  });
}

export function useCancelReminderMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reminderId: string) => cancelReminder(nodeId, reminderId),
    onSuccess: () => invalidateReminders(queryClient, nodeId),
  });
}
