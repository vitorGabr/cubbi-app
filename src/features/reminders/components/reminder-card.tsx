import { Pressable, Text, View } from 'react-native';

import { reminderKindOption } from '@/features/reminders/services/reminder-kinds';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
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
  const kind = reminderKindOption(reminder.kind);

  return (
    <Pressable
      accessibilityHint="Toque para alterar este lembrete"
      accessibilityLabel={`${kind.label}, ${formatCompactDateTime(triggerAt)}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-lg bg-inset px-3.5 py-3 active:opacity-70"
      onPress={onPress}>
      <Icon3D name={kind.icon} size={32} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[15px] text-foreground" numberOfLines={1}>
          {kind.label}
        </Text>
        <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground">
          {formatCompactDateTime(triggerAt)} · {recurrenceLabels[reminder.recurrence]}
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
