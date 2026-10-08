import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import type { DueChoice } from '@/features/loans/hooks/use-lend-form';
import { formatLoanDate } from '@/features/loans/services/loan-display';
import { toDueOn } from '@/features/loans/services/loan-schedule';
import {
  openAndroidReminderDatePicker,
  ReminderDatePicker,
} from '@/features/reminders/components/reminder-date-picker';
import { Chip } from '@/shared/components/ui/chip';
import { SectionTitle } from '@/shared/components/ui/section-title';

type LendDuePickerProps = {
  choice: DueChoice;
  customDate: Date | null;
  now: Date;
  pickerVisible: boolean;
  onChoose: (choice: DueChoice) => void;
  onConfirmDate: (date: Date) => void;
  onPickerVisible: (visible: boolean) => void;
};

export function LendDuePicker({
  choice,
  customDate,
  now,
  pickerVisible,
  onChoose,
  onConfirmDate,
  onPickerVisible,
}: LendDuePickerProps) {
  const { t } = useTranslation('loans');

  function pickDate(): void {
    if (Platform.OS === 'android') {
      openAndroidReminderDatePicker(customDate ?? now, onConfirmDate, false);
      return;
    }
    onPickerVisible(true);
  }

  return (
    <View className="gap-2.5">
      <SectionTitle title={t('lend.dueTitle')} variant="overline" />
      {pickerVisible ? (
        <ReminderDatePicker
          mode="date"
          title={t('lend.datePickerTitle')}
          value={customDate ?? now}
          onCancel={() => onPickerVisible(false)}
          onConfirm={onConfirmDate}
        />
      ) : (
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label={t('lend.dueWeek')}
            selected={choice === 'week'}
            onPress={() => onChoose('week')}
          />
          <Chip
            label={customDate ? formatLoanDate(toDueOn(customDate)) : t('lend.duePick')}
            selected={choice === 'custom'}
            onPress={pickDate}
          />
          <Chip
            label={t('lend.dueMonth')}
            selected={choice === 'month'}
            onPress={() => onChoose('month')}
          />
          <Chip
            label={t('lend.dueNone')}
            selected={choice === 'none'}
            onPress={() => onChoose('none')}
          />
        </View>
      )}
    </View>
  );
}
