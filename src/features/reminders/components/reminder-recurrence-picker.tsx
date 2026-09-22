import { useTranslation } from 'react-i18next';

import type { ReminderRecurrence } from '@/features/reminders/types/reminder.types';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';

const RECURRENCES: ReminderRecurrence[] = ['never', 'monthly', 'yearly'];

type ReminderRecurrencePickerProps = {
  value: ReminderRecurrence;
  onChange: (value: ReminderRecurrence) => void;
};

export function ReminderRecurrencePicker({ value, onChange }: ReminderRecurrencePickerProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const options = RECURRENCES.map((recurrence) => ({
    value: recurrence,
    label: t(`reminders:recurrence.${recurrence}`),
  }));

  return <SegmentedControl options={options} value={value} onChange={onChange} />;
}
