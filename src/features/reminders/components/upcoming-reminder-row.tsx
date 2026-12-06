import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { formatReminderDue } from '@/features/reminders/services/reminder-due';
import { reminderKindOption } from '@/features/reminders/services/reminder-kinds';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

type UpcomingReminderRowProps = {
  reminder: Reminder;
  onPress: () => void;
};

const ICON_SIZE = 34;

export function UpcomingReminderRow({ reminder, onPress }: UpcomingReminderRowProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const kind = reminderKindOption(reminder.kind);
  const due = formatReminderDue(reminder.nextTriggerAt ?? reminder.scheduledAt);

  return (
    <Pressable
      accessibilityHint={t('reminders:upcoming.hint')}
      accessibilityLabel={`${kind.shortLabel}: ${reminder.nodeTitle}, ${due.label}`}
      accessibilityRole="button"
      className="min-h-16 flex-row items-center gap-3.5 rounded-lg px-2 py-2 active:bg-secondary"
      onPress={onPress}>
      <View className="size-12 items-center justify-center rounded-md border border-border bg-input">
        <Icon3D name={kind.icon} size={ICON_SIZE} />
      </View>
      <View className="min-w-0 flex-1 gap-0.75">
        <Text className="font-sans-medium text-subhead leading-5 text-foreground" numberOfLines={1}>
          {reminder.nodeTitle}
        </Text>
        <Text
          className="font-sans text-footnote leading-4.5 text-muted-foreground"
          numberOfLines={1}>
          {kind.shortLabel}
        </Text>
      </View>
      <View className={cn('h-7 justify-center rounded-full px-2.5', due.urgent && 'bg-pill')}>
        <Text
          className={cn(
            'font-sans text-xs',
            due.urgent ? 'font-sans-semibold text-pill-foreground' : 'text-muted-foreground',
          )}>
          {due.label}
        </Text>
      </View>
    </Pressable>
  );
}
