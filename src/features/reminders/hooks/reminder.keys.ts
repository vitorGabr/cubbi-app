/**
 * Árvore própria, fora de `nodeKeys`: lembrete não altera nenhum campo do node,
 * então invalidar um nunca deve arrastar o outro. A feature também não pode
 * importar `features/nodes`.
 */
export const reminderKeys = {
  all: ['reminders'] as const,
  lists: () => [...reminderKeys.all, 'list'] as const,
  list: (nodeId: string) => [...reminderKeys.lists(), nodeId] as const,
  /** Preferências são do usuário, não de um node; ficam irmãs das listas. */
  preferences: () => [...reminderKeys.all, 'preferences'] as const,
};
