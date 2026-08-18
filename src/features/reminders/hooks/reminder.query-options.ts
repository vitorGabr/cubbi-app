import { queryOptions } from '@tanstack/react-query';

import { reminderKeys } from '@/features/reminders/hooks/reminder.keys';
import { getNodeReminders, getReminderPreferences } from '@/features/reminders/services/apis';

/** Mesmo motivo de `nodeQueryOptions`: o param da rota pode chegar `undefined`. */
export function nodeRemindersQueryOptions(nodeId: string | undefined) {
  const id = nodeId ?? '';

  return queryOptions({
    queryKey: reminderKeys.list(id),
    queryFn: () => getNodeReminders(id),
    enabled: id.length > 0,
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
