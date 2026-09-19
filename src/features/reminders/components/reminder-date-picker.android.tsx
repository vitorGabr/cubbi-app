import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useRef } from 'react';

import type { ReminderDatePickerProps } from './reminder-date-picker.types';

export function ReminderDatePicker({
  visible,
  value,
  onConfirm,
  onCancel,
}: ReminderDatePickerProps) {
  const latest = useRef({ value, onConfirm, onCancel });

  useEffect(() => {
    latest.current = { value, onConfirm, onCancel };
  }, [onCancel, onConfirm, value]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    DateTimePickerAndroid.open({
      value: latest.current.value,
      mode: 'date',
      minimumDate: new Date(),
      onDismiss: latest.current.onCancel,
      onValueChange: (_dateEvent, pickedDate) => {
        if (!pickedDate) {
          return;
        }

        DateTimePickerAndroid.open({
          value: pickedDate,
          mode: 'time',
          is24Hour: true,
          onDismiss: latest.current.onCancel,
          onValueChange: (_timeEvent, pickedTime) => {
            if (!pickedTime) {
              return;
            }

            const result = new Date(pickedDate);
            result.setHours(pickedTime.getHours(), pickedTime.getMinutes(), 0, 0);
            latest.current.onConfirm(result);
          },
        });
      },
    });
  }, [visible]);

  return null;
}
