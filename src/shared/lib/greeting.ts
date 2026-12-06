export type DayPeriod = 'morning' | 'afternoon' | 'evening';

const AFTERNOON_START_HOUR = 12;
const EVENING_START_HOUR = 18;
const MORNING_START_HOUR = 5;

export function dayPeriodOf(date: Date): DayPeriod {
  const hour = date.getHours();

  if (hour >= MORNING_START_HOUR && hour < AFTERNOON_START_HOUR) {
    return 'morning';
  }
  if (hour >= AFTERNOON_START_HOUR && hour < EVENING_START_HOUR) {
    return 'afternoon';
  }
  return 'evening';
}

export function firstNameOf(name: string | null | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? '';
}
