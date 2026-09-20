import type { ReminderRecurrence } from '@/features/reminders/types/reminder.types';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';

const options: { value: ReminderRecurrence; label: string }[] = [
  { value: 'never', label: 'Nunca' },
  { value: 'monthly', label: 'Mensal' },
  { value: 'yearly', label: 'Anual' },
];

type ReminderRecurrencePickerProps = {
  value: ReminderRecurrence;
  onChange: (value: ReminderRecurrence) => void;
};

export function ReminderRecurrencePicker({ value, onChange }: ReminderRecurrencePickerProps) {
  return <SegmentedControl options={options} value={value} onChange={onChange} />;
}
