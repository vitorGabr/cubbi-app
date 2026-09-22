import type { AppLocale } from '@/shared/i18n/locale';

export const reminderRecurrences = ['never', 'monthly', 'yearly'] as const;

export type ReminderRecurrence = (typeof reminderRecurrences)[number];

export const reminderKinds = ['confirm', 'return', 'expiry', 'warranty'] as const;

export type ReminderKind = (typeof reminderKinds)[number];

export type ReminderStatus = 'active' | 'cancelled' | 'completed';

export type Reminder = {
  id: string;
  nodeId: string;

  nodeTitle: string;

  scheduledAt: string;
  timezone: string;
  kind: ReminderKind;
  recurrence: ReminderRecurrence;
  status: ReminderStatus;

  nextTriggerAt: string | null;
  lastSentAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ReminderInput = {
  scheduledAt: string;

  timezone: string;
  kind: ReminderKind;
  recurrence: ReminderRecurrence;
};

export type ReminderPreferences = {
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
  token: string;
  platform: PushDevicePlatform;
  locale: AppLocale;
};
