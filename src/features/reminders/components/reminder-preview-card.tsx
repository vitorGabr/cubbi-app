import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { formatReminderDue } from '@/features/reminders/services/reminder-due';
import { reminderKindOption } from '@/features/reminders/services/reminder-kinds';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

export const REMINDER_PREVIEW_CARD_WIDTH = 200;

type ReminderPreviewCardProps = {
  reminder: Reminder;
  onPress: () => void;
};

export function ReminderPreviewCard({ reminder, onPress }: ReminderPreviewCardProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const kind = reminderKindOption(reminder.kind);
  const due = formatReminderDue(reminder.nextTriggerAt ?? reminder.scheduledAt);

  return (
    <Pressable
      accessibilityHint={t('reminders:preview.hint')}
      accessibilityLabel={`${kind.shortLabel}: ${reminder.nodeTitle}, ${due.label}`}
      accessibilityRole="button"
      className={cn(
        'gap-4 rounded-xl px-3.5 py-3.5 active:opacity-80',
        tintBackgroundClass[kind.tint],
      )}
      style={{ width: REMINDER_PREVIEW_CARD_WIDTH }}
      onPress={onPress}>
      <View className="flex-row items-start justify-between gap-2">
        <GlyphTile name={kind.icon} size={44} />
        <View className={cn('rounded-full px-2.5 py-1', due.urgent ? 'bg-primary' : 'bg-card')}>
          <Text
            className={cn(
              'font-sans-bold text-xs leading-4',
              due.urgent ? 'text-primary-foreground' : 'text-primary',
            )}>
            {due.label}
          </Text>
        </View>
      </View>
      <View>
        <Text className="font-sans-bold text-base leading-5 text-foreground" numberOfLines={1}>
          {reminder.nodeTitle}
        </Text>
        <Text className="mt-0.5 font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {kind.shortLabel}
        </Text>
      </View>
    </Pressable>
  );
}
