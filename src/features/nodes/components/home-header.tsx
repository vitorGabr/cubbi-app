import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { homeGreeting } from '@/features/nodes/services/home-greeting';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { initialsFor } from '@/shared/components/ui/avatar-utils';

type HomeHeaderProps = {
  hasReminders?: boolean;
  showQuestion?: boolean;
};

export function HomeHeader({ hasReminders = false, showQuestion = true }: HomeHeaderProps) {
  const { t } = useTranslation('nodes');
  const name = useAuthSession().session?.user.name;

  return (
    <View className="gap-8">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityLabel={t('home.openProfile')}
          accessibilityRole="button"
          className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-secondary"
          onPress={openMore}>
          <Text className="font-sans-semibold text-base text-foreground">
            {initialsFor(name ?? '').slice(0, 1)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel={t('home.reminders')}
          accessibilityRole="button"
          className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-secondary"
          onPress={openReminders}>
          <AppIcon name="bell" size={22} />
          {hasReminders ? (
            <View className="absolute right-2.5 top-2.5 size-2 rounded-full bg-primary" />
          ) : null}
        </Pressable>
      </View>
      <View className="gap-1.5 px-2">
        <Text className="font-sans text-subhead text-muted-foreground">{homeGreeting(name)}</Text>
        {showQuestion ? (
          <Text
            accessibilityRole="header"
            className="font-sans-semibold text-4xl leading-8.5 tracking-tight text-foreground">
            {t('home.question')}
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
