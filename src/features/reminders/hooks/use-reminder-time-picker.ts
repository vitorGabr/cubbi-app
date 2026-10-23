import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform } from 'react-native';

import { applyReminderTime, toReminderTime } from '@/features/reminders/services/reminder-presets';
import { useMountTime } from '@/shared/hooks/use-mount-time';

type ReminderTimePicker = {
  date: Date;
  iosPickerVisible: boolean;
  open: () => void;
  pick: (picked: Date | undefined) => void;
  closeIosPicker: () => void;
};

export function useReminderTimePicker(
  value: string,
  onChange: (value: string) => void,
): ReminderTimePicker {
  const [iosPickerVisible, setIosPickerVisible] = useState(false);
  const date = applyReminderTime(useMountTime(), value);

  function pick(picked: Date | undefined): void {
    if (picked) {
      onChange(toReminderTime(picked));
    }
  }

  function open(): void {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'time',
        is24Hour: true,
        onDismiss: () => undefined,
        onValueChange: (_, picked) => pick(picked),
      });
      return;
    }

    setIosPickerVisible((visible) => !visible);
  }

  return {
    date,
    iosPickerVisible,
    open,
    pick,
    closeIosPicker: () => setIosPickerVisible(false),
  };
}
