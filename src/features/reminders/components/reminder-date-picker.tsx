import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { Button } from '@/shared/components/ui/button';
import { colors } from '@/shared/design/theme';

type ReminderDatePickerProps = {
  visible: boolean;
  value: Date;
  onConfirm: (date: Date) => void;
  onCancel: () => void;
};

/**
 * Um seletor com duas caras porque a lib nativa não oferece um modo só: no
 * Android o diálogo é imperativo e separa data de hora; no iOS o spinner fica
 * inline no formSheet atual, pois um portal React seria desenhado atrás desse
 * modal nativo.
 */
export function ReminderDatePicker({
  visible,
  value,
  onConfirm,
  onCancel,
}: ReminderDatePickerProps) {
  const [draft, setDraft] = useState(value);
  // As callbacks e o valor inicial mudam a cada render da tela; guardar em ref
  // deixa o efeito depender só de `visible`, que é o que abre o diálogo.
  const latest = useRef({ value, onConfirm, onCancel });

  useEffect(() => {
    latest.current = { value, onConfirm, onCancel };
  }, [onCancel, onConfirm, value]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    setDraft(latest.current.value);

    if (Platform.OS !== 'android') {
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

  if (Platform.OS === 'android') {
    return null;
  }

  if (!visible) {
    return null;
  }

  return (
    <View className="gap-3 rounded-xl border border-border bg-background p-4">
      <Text className="font-sans-bold text-[17px] text-foreground">Escolher data e hora</Text>

      <DateTimePicker
        display="spinner"
        locale="pt-BR"
        minimumDate={new Date()}
        mode="datetime"
        textColor={colors.foreground}
        themeVariant="light"
        value={draft}
        onDismiss={onCancel}
        onValueChange={(_dateEvent, pickedDate) => {
          if (pickedDate) {
            setDraft(pickedDate);
          }
        }}
      />

      <View className="flex-row gap-3">
        <Button className="flex-1" label="Cancelar" variant="secondary" onPress={onCancel} />
        <Button className="flex-1" label="Pronto" onPress={() => onConfirm(draft)} />
      </View>
    </View>
  );
}
