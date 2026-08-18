import { queryOptions } from '@tanstack/react-query';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { getNodeReminders, getReminderPreferences } from '@/features/reminders/services/apis';

export function nodeRemindersQueryOptions(nodeId: string) {
  return queryOptions({
    queryKey: reminderKeys.list(nodeId),
    queryFn: () => getNodeReminders(nodeId),
    enabled: nodeId.length > 0,
    // As mutações invalidam esta chave na hora; o tempo só evita que a lista
    // semeada pelo payload agregado da tela de detalhe refaça a chamada ao montar.
    staleTime: 5 * 60_000,
  });
}

export function reminderPreferencesQueryOptions() {
  return queryOptions({
    queryKey: reminderKeys.preferences(),
    queryFn: () => getReminderPreferences(),
    // Só muda quando o usuário edita na tela de Ajustes; o sheet lê isso a cada
    // abertura para montar os atalhos e não deve refazer a chamada toda vez.
    staleTime: 10 * 60_000,
  });
}
