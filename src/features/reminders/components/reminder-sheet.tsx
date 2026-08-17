import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { ReminderDatePicker } from '@/features/reminders/components/reminder-date-picker';
import { ReminderRecurrencePicker } from '@/features/reminders/components/reminder-recurrence-picker';
import {
  ReminderWhenGrid,
  type ReminderWhenSelection,
} from '@/features/reminders/components/reminder-when-grid';
import { getDeviceTimezone } from '@/features/reminders/services/device-timezone';
import {
  buildReminderPresets,
  defaultReminderTime,
  type ReminderPreset,
} from '@/features/reminders/services/reminder-presets';
import type {
  Reminder,
  ReminderInput,
  ReminderRecurrence,
} from '@/features/reminders/types/reminder.types';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { shadows } from '@/shared/design/theme';
import { formatCompactDateTime } from '@/shared/lib/date';

/** O uniwind só entende `className` em componentes do react-native. */
const AnimatedView = withUniwind(Animated.View);

type ReminderSheetProps = {
  visible: boolean;
  nodeTitle: string;
  /** Linha de contexto do mockup ("Chave reserva · Quarto"). */
  contextLabel?: string;
  /** Presente quando o sheet está editando um lembrete já criado. */
  reminder?: Reminder;
  reminderTime?: string;
  pending?: boolean;
  errorMessage?: string;
  onSubmit: (input: ReminderInput) => void;
  onClose: () => void;
};

/**
 * Usa o `Modal` do react-native pelo mesmo motivo do `ActionSheet`: um portal
 * montado acima do navigator fica atrás da tela nativa do stack.
 */
export function ReminderSheet({
  visible,
  nodeTitle,
  contextLabel,
  reminder,
  reminderTime = defaultReminderTime,
  pending = false,
  errorMessage,
  onSubmit,
  onClose,
}: ReminderSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const slide = useRef(new Animated.Value(0)).current;
  const [presets, setPresets] = useState<ReminderPreset[]>([]);
  const [selection, setSelection] = useState<ReminderWhenSelection>({
    kind: 'preset',
    presetId: 'tomorrow',
  });
  const [customDate, setCustomDate] = useState<Date>(new Date());
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>('never');
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  useEffect(() => {
    if (!visible) {
      slide.setValue(0);
      return;
    }

    // Os atalhos dependem da hora atual: recalcular na abertura evita mostrar
    // "Hoje" disponível num app que ficou horas em segundo plano.
    setPresets(buildReminderPresets(new Date(), reminderTime));

    if (reminder) {
      setCustomDate(new Date(reminder.scheduledAt));
      setSelection({ kind: 'custom' });
      setRecurrence(reminder.recurrence);
    } else {
      setSelection({ kind: 'preset', presetId: 'tomorrow' });
      setRecurrence('never');
    }

    Animated.spring(slide, {
      toValue: 1,
      damping: 20,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [reminder, reminderTime, slide, visible]);

  const selectedDate =
    selection.kind === 'custom'
      ? customDate
      : (presets.find((preset) => preset.id === selection.presetId)?.date ?? customDate);

  function submit(): void {
    onSubmit({
      // A API aceita `Z` ou offset; o ISO nativo já sai em UTC.
      scheduledAt: selectedDate.toISOString(),
      timezone: getDeviceTimezone(),
      recurrence,
    });
  }

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      visible={visible}
      onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/45">
        <Pressable
          accessibilityLabel="Fechar lembrete"
          accessibilityRole="button"
          className="flex-1"
          onPress={onClose}
        />

        <AnimatedView
          className="rounded-t-sheet bg-card px-6 pt-2.5"
          style={{
            boxShadow: shadows.float,
            maxHeight: windowHeight * 0.86,
            transform: [
              { translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
            ],
          }}>
          <View className="mb-4 h-1 w-10 self-center rounded-full bg-border-strong" />

          <ScrollView
            bounces={false}
            contentContainerClassName="gap-5 pb-2"
            contentContainerStyle={{ paddingBottom: insets.bottom + 8 }}
            showsVerticalScrollIndicator={false}>
            <View>
              <Text className="font-sans-extrabold text-[26px] text-foreground">
                Lembrar deste item
              </Text>
              <Text
                className="mt-1 font-sans text-[16px] text-muted-foreground-2"
                numberOfLines={1}>
                {contextLabel ? `${nodeTitle} · ${contextLabel}` : nodeTitle}
              </Text>
            </View>

            <View className="gap-3">
              <Text className="font-sans-bold text-[13px] uppercase tracking-wide text-muted-foreground-3">
                Quando
              </Text>
              <ReminderWhenGrid
                customHint={formatCompactDateTime(customDate.toISOString())}
                presets={presets}
                selection={selection}
                onPickCustom={() => setDatePickerVisible(true)}
                onSelectPreset={(preset) => setSelection({ kind: 'preset', presetId: preset.id })}
              />
            </View>

            <View className="gap-3">
              <Text className="font-sans-bold text-[13px] uppercase tracking-wide text-muted-foreground-3">
                Repetir
              </Text>
              <ReminderRecurrencePicker value={recurrence} onChange={setRecurrence} />
            </View>

            <FormError message={errorMessage} />

            <View className="flex-row gap-3">
              <Button
                className="flex-1"
                disabled={pending}
                label="Cancelar"
                variant="secondary"
                onPress={onClose}
              />
              <Button
                className="flex-[1.6]"
                label={reminder ? 'Salvar lembrete' : 'Criar lembrete'}
                pending={pending}
                onPress={submit}
              />
            </View>
          </ScrollView>
        </AnimatedView>
      </View>

      <ReminderDatePicker
        value={selectedDate}
        visible={datePickerVisible}
        onCancel={() => setDatePickerVisible(false)}
        onConfirm={(date) => {
          setCustomDate(date);
          setSelection({ kind: 'custom' });
          setDatePickerVisible(false);
        }}
      />
    </Modal>
  );
}
