import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { formatReminderDue } from '@/features/reminders/services/reminder-due';
import { reminderKindOption } from '@/features/reminders/services/reminder-kinds';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { cn } from '@/shared/lib/cn';

type ReminderRowProps = {
  reminder: Reminder;
  onPress: () => void;
};

export function ReminderRow({ reminder, onPress }: ReminderRowProps) {
  const { t } = useTranslation('reminders');
  const kind = reminderKindOption(reminder.kind);
  const due = formatReminderDue(reminder.nextTriggerAt ?? reminder.scheduledAt);

  return (
    <Pressable
      accessibilityHint={t('list.hint')}
      accessibilityLabel={`${kind.shortLabel}: ${reminder.nodeTitle}, ${due.label}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 py-2 active:opacity-70"
      onPress={onPress}>
      <GlyphTile name={kind.icon} size={48} tint={kind.tint} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-sans-medium text-subhead text-foreground" numberOfLines={1}>
          {reminder.nodeTitle}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {kind.shortLabel}
        </Text>
      </View>
      <Text
        className={cn(
          'text-xs',
          due.urgent ? 'font-sans-semibold text-primary' : 'font-sans text-muted-foreground',
        )}>
        {due.label}
      </Text>
    </Pressable>
  );
}
