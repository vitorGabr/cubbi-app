import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { reminderKindOption } from '@/features/reminders/services/reminder-kinds';
import { describeRepeatDays } from '@/features/reminders/services/reminder-repeat';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { formatCompactDateTime } from '@/shared/lib/date';

type ReminderCardProps = {
  reminder: Reminder;
  cancelPending?: boolean;
  onPress: () => void;
  onCancel: () => void;
};

export function ReminderCard({ reminder, cancelPending, onPress, onCancel }: ReminderCardProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const triggerAt = reminder.nextTriggerAt ?? reminder.scheduledAt;
  const kind = reminderKindOption(reminder.kind);

  return (
    <Pressable
      accessibilityHint={t('reminders:card.hint')}
      accessibilityLabel={`${kind.label}, ${formatCompactDateTime(triggerAt)}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-lg bg-inset px-3.5 py-3 active:opacity-70"
      onPress={onPress}>
      <GlyphTile name={kind.icon} size={32} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
          {kind.label}
        </Text>
        <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
          {formatCompactDateTime(triggerAt)} · {describeRepeatDays(reminder.repeatDays)}
        </Text>
      </View>
      <Pressable
        accessibilityLabel={t('reminders:card.remove')}
        accessibilityRole="button"
        accessibilityState={{ busy: cancelPending }}
        className="p-2 active:opacity-60"
        disabled={cancelPending}
        hitSlop={8}
        onPress={onCancel}>
        <AppIcon colorClassName="accent-muted-foreground-3" name="close" size={18} />
      </Pressable>
    </Pressable>
  );
}
