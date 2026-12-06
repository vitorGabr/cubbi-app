import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppearanceSheet } from '@/features/appearance/components/appearance-sheet';
import { LanguageSheet } from '@/features/appearance/components/language-sheet';
import { useThemePreference } from '@/features/appearance/hooks/use-theme-preference';
import { themePreferenceLabel } from '@/features/appearance/services/theme-preference';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useReminderPreferencesQuery } from '@/features/reminders/hooks/use-reminder-query';
import { PlanUsageSummary } from '@/features/subscriptions/components/plan-usage-summary';
import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Avatar } from '@/shared/components/ui/avatar';
import { ListRow } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { links } from '@/shared/config/links';
import { useLocalePreference } from '@/shared/i18n/use-locale';
import { appVersionLabel } from '@/shared/lib/app-version';
import { openUrl } from '@/shared/lib/open-url';

export default function MoreScreen() {
  const { t } = useTranslation(['settings', 'common']);
  const { session } = useAuthSession();
  const subscriptionQuery = useSubscriptionQuery();
  const planAccess = usePlanAccess();
  const preferencesQuery = useReminderPreferencesQuery();
  const [themePreference] = useThemePreference();
  const [localePreference] = useLocalePreference();
  const [appearanceVisible, setAppearanceVisible] = useState(false);
  const [languageVisible, setLanguageVisible] = useState(false);

  const name = session?.user.name || t('settings:more.defaultUserName');

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-3.5 px-4 pb-8 pt-2"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityLabel={`${t('settings:more.openProfile')}: ${name}`}
          accessibilityRole="button"
          className="flex-row items-center gap-3.5 rounded-2xl px-2 py-1 active:bg-card"
          onPress={() => router.push('/profile')}>
          <Avatar imageUri={session?.user.image} name={name} size="lg" />
          <View className="min-w-0 flex-1 gap-1.5">
            <Text className="font-sans-semibold text-body text-foreground" numberOfLines={1}>
              {name}
            </Text>
            <PlanUsageSummary
              isPremium={planAccess.isPremium}
              subscription={subscriptionQuery.data}
            />
          </View>
        </Pressable>

        <View className="gap-2.5">
          <View className="flex-row gap-2.5">
            <ShortcutCard
              icon="box"
              label={t('settings:more.allItems')}
              onPress={() => router.push('/items')}
            />
            <ShortcutCard
              icon="sofa"
              label={t('settings:more.myEnvironments')}
              onPress={() => router.push('/environments')}
            />
          </View>
          <View className="flex-row gap-2.5">
            <ShortcutCard
              icon="bell"
              label={t('settings:more.reminders')}
              onPress={() => router.push('/reminders')}
            />
            <ShortcutCard
              icon="chart"
              label={t('settings:more.insights')}
              onPress={() => router.push('/insights')}
            />
          </View>
        </View>

        <View className="-mx-2 mt-1">
          <ListRow
            icon="crown"
            title={t('settings:more.premium')}
            onPress={() => router.push('/subscription')}
          />
          <ListRow
            icon="moon"
            title={t('settings:more.appearance')}
            value={themePreferenceLabel(themePreference)}
            onPress={() => setAppearanceVisible(true)}
          />
          <ListRow
            icon="globe"
            title={t('common:language.title')}
            value={t(`common:language.${localePreference}`)}
            onPress={() => setLanguageVisible(true)}
          />
          <ListRow
            icon="clock"
            title={t('settings:more.reminderTime')}
            value={preferencesQuery.data?.reminderTime}
            onPress={() => router.push('/profile/reminders')}
          />
          <ListRow
            icon="help"
            title={t('settings:more.help')}
            onPress={() =>
              void openUrl(
                `mailto:${links.supportEmail}?subject=${encodeURIComponent(t('settings:more.helpMailSubject'))}`,
              )
            }
          />
          <ListRow
            icon="lock"
            title={t('settings:more.privacyPolicy')}
            onPress={() => void openUrl(links.privacyPolicy)}
          />
        </View>

        <Text className="pt-1 text-center font-sans text-xs text-muted-foreground">
          {appVersionLabel()}
        </Text>
      </ScrollView>

      <AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />
      <LanguageSheet visible={languageVisible} onClose={() => setLanguageVisible(false)} />
    </Screen>
  );
}

type ShortcutCardProps = {
  icon: AppIconName;
  label: string;
  onPress: () => void;
};

function ShortcutCard({ icon, label, onPress }: ShortcutCardProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="h-23 flex-1 justify-between rounded-2xl border border-border bg-card p-3.5 active:bg-secondary"
      onPress={onPress}>
      <AppIcon name={icon} size={22} />
      <Text className="font-sans-medium text-subhead text-foreground" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
