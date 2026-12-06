import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { TabDockSpacer } from '@/features/command/components/tab-dock-inset';
import { AppearanceSheet } from '@/features/appearance/components/appearance-sheet';
import { LanguageSheet } from '@/features/appearance/components/language-sheet';
import { useThemePreference } from '@/features/appearance/hooks/use-theme-preference';
import { themePreferenceLabel } from '@/features/appearance/services/theme-preference';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { ProfilePlanRow } from '@/features/subscriptions/components/profile-plan-row';
import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { ListRow } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { links } from '@/shared/config/links';
import { useLocalePreference } from '@/shared/i18n/use-locale';
import { appVersionLabel } from '@/shared/lib/app-version';
import { openUrl } from '@/shared/lib/open-url';

type Shortcut = {
  icon: AppIconName;
  labelKey: 'more.allItems' | 'more.myEnvironments' | 'more.reminders' | 'more.insights';
  href: '/items' | '/environments' | '/reminders' | '/insights';
};

const SHORTCUTS: readonly Shortcut[] = [
  { icon: 'list', labelKey: 'more.allItems', href: '/items' },
  { icon: 'box', labelKey: 'more.myEnvironments', href: '/environments' },
  { icon: 'clock', labelKey: 'more.reminders', href: '/reminders' },
  { icon: 'chart', labelKey: 'more.insights', href: '/insights' },
];

export default function MoreScreen() {
  const { t } = useTranslation(['settings', 'common']);
  const { session } = useAuthSession();
  const subscriptionQuery = useSubscriptionQuery();
  const planAccess = usePlanAccess();
  const [themePreference] = useThemePreference();
  const [localePreference] = useLocalePreference();
  const [appearanceVisible, setAppearanceVisible] = useState(false);
  const [languageVisible, setLanguageVisible] = useState(false);

  const name = session?.user.name || t('settings:more.defaultUserName');

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-3.5 px-4 pb-2 pt-2"
        showsVerticalScrollIndicator={false}>
        <ProfilePlanRow
          imageUri={session?.user.image}
          isPremium={planAccess.isPremium}
          name={name}
          subscription={subscriptionQuery.data}
          onPress={() => router.push('/profile')}
        />

        <View className="flex-row flex-wrap gap-2.5">
          {SHORTCUTS.map((shortcut) => (
            <Pressable
              accessibilityLabel={t(`settings:${shortcut.labelKey}`)}
              accessibilityRole="button"
              className="h-23 grow basis-2/5 justify-between rounded-panel border border-border bg-card p-3.5 active:bg-secondary"
              key={shortcut.href}
              onPress={() => router.push(shortcut.href)}>
              <AppIcon name={shortcut.icon} size={22} strokeWidth={1.8} />
              <Text className="font-sans-medium text-subhead text-foreground" numberOfLines={1}>
                {t(`settings:${shortcut.labelKey}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="mt-1">
          <ListRow
            icon="sparkles"
            title={t('settings:more.premium')}
            variant="plain"
            onPress={() => router.push('/subscription')}
          />
          <ListRow
            icon="moon"
            chevron={false}
            title={t('settings:more.appearance')}
            value={themePreferenceLabel(themePreference)}
            variant="plain"
            onPress={() => setAppearanceVisible(true)}
          />
          <ListRow
            icon="text"
            chevron={false}
            title={t('common:language.title')}
            value={t(`common:language.${localePreference}`)}
            variant="plain"
            onPress={() => setLanguageVisible(true)}
          />
          <ListRow
            icon="help"
            title={t('settings:more.help')}
            variant="plain"
            onPress={() =>
              void openUrl(
                `mailto:${links.supportEmail}?subject=${encodeURIComponent(t('settings:more.helpMailSubject'))}`,
              )
            }
          />
          <ListRow
            icon="lock"
            title={t('settings:more.privacyPolicy')}
            variant="plain"
            onPress={() => void openUrl(links.privacyPolicy)}
          />
        </View>

        <Text className="pt-2 text-center font-sans text-xs text-muted-foreground-3">
          {appVersionLabel()}
        </Text>
        <TabDockSpacer />
      </ScrollView>

      <AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />
      <LanguageSheet visible={languageVisible} onClose={() => setLanguageVisible(false)} />
    </Screen>
  );
}
