import { useMutation, useQueryClient } from '@tanstack/react-query';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { updateReminderPreferences } from '@/features/reminders/services/apis';
import type { UpdateReminderPreferencesInput } from '@/features/reminders/types/reminder.types';

export function useUpdateReminderPreferencesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateReminderPreferencesInput) => updateReminderPreferences(input),

    onSuccess: (preferences) => queryClient.setQueryData(reminderKeys.preferences(), preferences),
  });
}
