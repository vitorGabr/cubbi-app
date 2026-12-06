import { t } from '@/shared/i18n/translate';

export type DayPeriod = 'morning' | 'afternoon' | 'evening';

const MORNING_START_HOUR = 5;
const AFTERNOON_START_HOUR = 12;
const EVENING_START_HOUR = 18;

const GREETING_KEYS = {
  morning: 'nodes:home.greeting.morning',
  afternoon: 'nodes:home.greeting.afternoon',
  evening: 'nodes:home.greeting.evening',
} as const satisfies Record<DayPeriod, string>;

const NAMED_GREETING_KEYS = {
  morning: 'nodes:home.greetingNamed.morning',
  afternoon: 'nodes:home.greetingNamed.afternoon',
  evening: 'nodes:home.greetingNamed.evening',
} as const satisfies Record<DayPeriod, string>;

export function dayPeriodOf(date: Date): DayPeriod {
  const hour = date.getHours();
  if (hour >= MORNING_START_HOUR && hour < AFTERNOON_START_HOUR) return 'morning';
  if (hour >= AFTERNOON_START_HOUR && hour < EVENING_START_HOUR) return 'afternoon';
  return 'evening';
}

export function firstNameOf(name: string | null | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? '';
}

export function homeGreeting(name: string | null | undefined, date: Date = new Date()): string {
  const period = dayPeriodOf(date);
  const firstName = firstNameOf(name);
  return firstName ? t(NAMED_GREETING_KEYS[period], { name: firstName }) : t(GREETING_KEYS[period]);
}
