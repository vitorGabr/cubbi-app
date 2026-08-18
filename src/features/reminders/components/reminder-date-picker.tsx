import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';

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
 * Android o diálogo é imperativo e separa data de hora; no iOS o spinner é
 * inline e precisa de um container nosso com botão de confirmar.
 */
export function ReminderDatePicker({
  visible,
  value,
  onConfirm,
  onCancel,
}: ReminderDatePickerProps) {
  const [draft, setDraft] = useState(value);
  // As callbacks e o valor inicial mudam a cada render do sheet; guardar em ref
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

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onCancel}>
      <View className="flex-1 justify-end bg-black/45">
        <Pressable
          accessibilityLabel="Fechar seleção de data"
          accessibilityRole="button"
          className="flex-1"
          onPress={onCancel}
        />

        <View className="gap-3 rounded-t-sheet bg-card px-5 pb-8 pt-5">
          <Text className="text-center font-sans-extrabold text-[17px] text-foreground">
            Escolher data
          </Text>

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

          <Button label="Pronto" onPress={() => onConfirm(draft)} />
        </View>
      </View>
    </Modal>
  );
}
