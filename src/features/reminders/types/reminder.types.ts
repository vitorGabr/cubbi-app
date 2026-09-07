/** Só existem três cadências no contrato; `never` é um disparo único. */
export const reminderRecurrences = ['never', 'monthly', 'yearly'] as const;

export type ReminderRecurrence = (typeof reminderRecurrences)[number];

/** Motivo do lembrete; muda o texto da notificação e o ícone na tela. */
export const reminderKinds = ['confirm', 'return', 'expiry'] as const;

export type ReminderKind = (typeof reminderKinds)[number];

/**
 * `cancelled` e `completed` continuam vindo no `GET` — a lista da tela filtra
 * por `active` para não mostrar lembrete já disparado ou desfeito.
 */
export type ReminderStatus = 'active' | 'cancelled' | 'completed';

export type Reminder = {
  id: string;
  nodeId: string;
  /** Vem desnormalizado do servidor; a feature não precisa carregar o node inteiro. */
  nodeTitle: string;
  /** Sempre UTC (`...Z`) na resposta, mesmo tendo sido criado com offset local. */
  scheduledAt: string;
  timezone: string;
  kind: ReminderKind;
  recurrence: ReminderRecurrence;
  status: ReminderStatus;
  /** `null` quando o lembrete não vai mais disparar (cancelado ou único já enviado). */
  nextTriggerAt: string | null;
  lastSentAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * O `PATCH` exige os três campos igual ao `POST` (`UpdateReminder` não tem nada
 * opcional no swagger), então a edição sempre manda o objeto completo.
 */
export type ReminderInput = {
  /** ISO 8601 com `Z` ou offset — `Date.toISOString()` atende. */
  scheduledAt: string;
  /** IANA (`America/Sao_Paulo`), máximo de 64 caracteres. */
  timezone: string;
  kind: ReminderKind;
  recurrence: ReminderRecurrence;
};

export type ReminderPreferences = {
  /** `HH:mm` em 24h; é o horário padrão dos atalhos do sheet. */
  reminderTime: string;
  timezone: string;
};

export type UpdateReminderPreferencesInput = Partial<ReminderPreferences>;

export type PushDevicePlatform = 'ios' | 'android';

export type PushDevice = {
  id: string;
  token: string;
  platform: PushDevicePlatform;
  active: boolean;
  lastSeenAt: string;
  createdAt: string;
  updatedAt: string;
};

export type RegisterPushDeviceInput = {
  /** Formato `ExpoPushToken[...]`; o servidor valida por regex. */
  token: string;
  platform: PushDevicePlatform;
};
