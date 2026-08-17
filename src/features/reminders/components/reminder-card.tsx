import { Pressable, Text, View } from 'react-native';

import type { Reminder } from '@/features/reminders/types/reminder.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { formatCompactDateTime } from '@/shared/lib/date';

const recurrenceLabels: Record<Reminder['recurrence'], string> = {
  never: 'Uma vez',
  monthly: 'Todo mês',
  yearly: 'Todo ano',
};

type ReminderCardProps = {
  reminder: Reminder;
  cancelPending?: boolean;
  onPress: () => void;
  onCancel: () => void;
};

export function ReminderCard({ reminder, cancelPending, onPress, onCancel }: ReminderCardProps) {
  // `nextTriggerAt` é o que o servidor realmente vai disparar; nas recorrências
  // ele já aponta para a próxima ocorrência, e não para a data original.
  const triggerAt = reminder.nextTriggerAt ?? reminder.scheduledAt;

  return (
    <Pressable
      accessibilityHint="Toque para alterar este lembrete"
      accessibilityLabel={`Lembrete em ${formatCompactDateTime(triggerAt)}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-xl bg-background px-4 py-3.5 active:opacity-70"
      onPress={onPress}>
      <View className="h-10 w-10 items-center justify-center rounded-md bg-accent">
        <AppIcon color={colors.primary} name="clock" size={19} />
      </View>

      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[15px] text-foreground" numberOfLines={1}>
          {formatCompactDateTime(triggerAt)}
        </Text>
        <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground-3">
          {recurrenceLabels[reminder.recurrence]}
        </Text>
      </View>

      <Pressable
        accessibilityLabel="Remover lembrete"
        accessibilityRole="button"
        accessibilityState={{ busy: cancelPending }}
        className="p-2 active:opacity-60"
        disabled={cancelPending}
        hitSlop={8}
        onPress={onCancel}>
        <AppIcon color={colors.mutedForeground3} name="close" size={18} />
      </Pressable>
    </Pressable>
  );
}
