import { useMutation, useQueryClient } from '@tanstack/react-query';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { updateReminderPreferences } from '@/features/reminders/services/apis';
import type { UpdateReminderPreferencesInput } from '@/features/reminders/types/reminder.types';

export function useUpdateReminderPreferencesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateReminderPreferencesInput) => updateReminderPreferences(input),
    // A resposta já é o estado completo das preferências; escrever direto evita
    // um refetch e mantém os atalhos do sheet certos assim que a tela fecha.
    onSuccess: (preferences) => queryClient.setQueryData(reminderKeys.preferences(), preferences),
  });
}
