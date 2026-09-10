import { useMutation, useQueryClient } from '@tanstack/react-query';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { cancelReminder, createReminder, updateReminder } from '@/features/reminders/services/apis';
import type { ReminderInput } from '@/features/reminders/types/reminder.types';

export function useCreateReminderMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ReminderInput) => createReminder(nodeId, input),

    onSuccess: () => queryClient.invalidateQueries({ queryKey: reminderKeys.list(nodeId) }),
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reminderKeys.list(nodeId) }),
  });
}

export function useCancelReminderMutation(nodeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reminderId: string) => cancelReminder(nodeId, reminderId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reminderKeys.list(nodeId) }),
  });
}
