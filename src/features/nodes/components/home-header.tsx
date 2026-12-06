import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { Avatar } from '@/shared/components/ui/avatar';
import { IconButton } from '@/shared/components/ui/icon-button';
import { useDayPeriod } from '@/shared/hooks/use-day-period';
import { firstNameOf } from '@/shared/lib/greeting';

type HomeHeaderProps = {
  hasUpcomingReminders?: boolean;
  question?: boolean;
};

export function HomeHeader({ hasUpcomingReminders = false, question = true }: HomeHeaderProps) {
  const { t } = useTranslation(['nodes', 'settings']);
  const { session } = useAuthSession();
  const fullName = session?.user.name ?? '';
  const firstName = firstNameOf(fullName);
  const dayPeriod = useDayPeriod();
  const greeting = t(`nodes:home.greeting.${dayPeriod}`);

  return (
    <View className="gap-8.5">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityLabel={t('settings:more.openProfile')}
          accessibilityRole="button"
          className="active:opacity-70"
          hitSlop={6}
          onPress={openMore}>
          <Avatar
            imageUri={session?.user.image}
            name={fullName || t('settings:more.defaultUserName')}
            size="md"
            variant="outline"
          />
        </Pressable>
        <View>
          <IconButton
            accessibilityHint={hasUpcomingReminders ? t('nodes:home.remindersPending') : undefined}
            accessibilityLabel={t('nodes:home.reminders')}
            icon="bell"
            onPress={openReminders}
          />
          {hasUpcomingReminders ? (
            <View
              className="absolute top-2.5 right-2.75 size-2 rounded-full bg-primary"
              pointerEvents="none"
            />
          ) : null}
        </View>
      </View>
      <View className="gap-1.5 px-2">
        <Text className="font-sans text-subhead text-muted-foreground">
          {firstName ? t('nodes:home.greetingWithName', { greeting, name: firstName }) : greeting}
        </Text>
        {question ? (
          <Text
            accessibilityRole="header"
            className="font-sans-semibold text-4xl leading-8.5 tracking-tight text-foreground">
            {t('nodes:home.question')}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function openMore(): void {
  router.navigate('/settings');
}

function openReminders(): void {
  router.push('/reminders');
}
