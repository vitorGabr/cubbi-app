import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import {
  REMINDER_PREVIEW_CARD_WIDTH,
  ReminderPreviewCard,
} from '@/features/reminders/components/reminder-preview-card';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { SectionTitle } from '@/shared/components/ui/section-title';

const CARD_GAP = 12;
const SCREEN_PADDING = 20;

type HomeRemindersSectionProps = {
  reminders: Reminder[];
};

export function HomeRemindersSection({ reminders }: HomeRemindersSectionProps) {
  const { t } = useTranslation(['reminders', 'common']);

  return (
    <View className="gap-3">
      <SectionTitle title={t('reminders:home.title')} />
      {reminders.length === 0 ? (
        <RemindersEmptyCard />
      ) : (
        <ScrollView
          contentContainerStyle={{ gap: CARD_GAP, paddingHorizontal: SCREEN_PADDING }}
          decelerationRate="fast"
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToAlignment="start"
          snapToInterval={REMINDER_PREVIEW_CARD_WIDTH + CARD_GAP}
          style={{ marginHorizontal: -SCREEN_PADDING }}>
          {reminders.map((reminder) => (
            <ReminderPreviewCard
              key={reminder.id}
              reminder={reminder}
              onPress={() => router.push(`/nodes/${reminder.nodeId}`)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function RemindersEmptyCard() {
  const { t } = useTranslation(['reminders', 'common']);

  return (
    <Card className="flex-row items-center gap-3 py-4 pl-5 pr-3" variant="accent">
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-sans-extrabold text-body leading-5.5 tracking-snug text-foreground">
          {t('reminders:home.emptyTitle')}
        </Text>
        <Text className="font-sans text-footnote leading-4.5 text-muted-foreground">
          {t('reminders:home.emptyBody')}
        </Text>
        <Button
          className="mt-2.5 self-start"
          icon="bell"
          label={t('reminders:home.emptyAction')}
          size="sm"
          onPress={() => router.push('/search')}
        />
      </View>
      <GlyphTile name="lembrete" size={104} />
    </Card>
  );
}
