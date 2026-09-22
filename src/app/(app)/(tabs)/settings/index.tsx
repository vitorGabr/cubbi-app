import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppearanceSheet } from '@/features/appearance/components/appearance-sheet';
import { LanguageSheet } from '@/features/appearance/components/language-sheet';
import { useThemePreference } from '@/features/appearance/hooks/use-theme-preference';
import { themePreferenceLabel } from '@/features/appearance/services/theme-preference';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { useReminderPreferencesQuery } from '@/features/reminders/hooks/use-reminder-query';
import { PlanUsageCard } from '@/features/subscriptions/components/plan-usage-card';
import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Avatar } from '@/shared/components/ui/avatar';
import { Card } from '@/shared/components/ui/card';
import { ListDivider, ListGroup, ListRow } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { links } from '@/shared/config/links';
import { useLocalePreference } from '@/shared/i18n/use-locale';
import { appVersionLabel } from '@/shared/lib/app-version';
import { openUrl } from '@/shared/lib/open-url';

const RECENT_FETCH_LIMIT = 100;

export default function MoreScreen() {
  const { t } = useTranslation(['settings', 'common']);
  const { session } = useAuthSession();
  const rootsQuery = useRootNodesQuery();
  const recentQuery = useRecentNodesQuery(RECENT_FETCH_LIMIT);
  const subscriptionQuery = useSubscriptionQuery();
  const planAccess = usePlanAccess();
  const preferencesQuery = useReminderPreferencesQuery();
  const [themePreference] = useThemePreference();
  const [localePreference] = useLocalePreference();
  const [appearanceVisible, setAppearanceVisible] = useState(false);
  const [languageVisible, setLanguageVisible] = useState(false);

  const name = session?.user.name || t('settings:more.defaultUserName');
  const email = session?.user.email ?? '';
  const environmentsCount = rootsQuery.data?.length;

  const itemsCount =
    subscriptionQuery.data?.usage.nodes ??
    recentQuery.data?.filter((node) => !isEnvironment(node)).length;

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}>
        <ScreenHeader title={t('settings:more.title')} variant="plain" />

        <Card
          accessibilityLabel={t('settings:more.openProfile')}
          className="flex-row items-center gap-3.5 rounded-2xl px-4 py-3.5"
          onPress={() => router.push('/profile')}>
          <Avatar imageUri={session?.user.image} name={name} size="md" />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-bold text-body text-foreground" numberOfLines={1}>
              {name}
            </Text>
            <Text
              className="mt-0.5 font-sans text-footnote text-muted-foreground"
              numberOfLines={1}>
              {email}
            </Text>
          </View>
          <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
        </Card>

        <PlanUsageCard
          isPremium={planAccess.isPremium}
          subscription={subscriptionQuery.data}
          onPress={() => router.push('/subscription')}
        />

        <View className="gap-2">
          <SectionTitle title={t('settings:more.organization')} variant="overline" />
          <ListGroup>
            <ListRow
              icon3d="sofa"
              title={t('settings:more.myEnvironments')}
              value={environmentsCount !== undefined ? String(environmentsCount) : undefined}
              onPress={() => router.push('/environments')}
            />
            <ListDivider />
            <ListRow
              icon3d="etiqueta"
              title={t('settings:more.allItems')}
              value={itemsCount !== undefined ? String(itemsCount) : undefined}
              onPress={() => router.push('/items')}
            />
            <ListDivider />
            <ListRow
              icon3d="resumo-da-casa"
              title={t('settings:more.insights')}
              onPress={() => router.push('/insights')}
            />
          </ListGroup>
        </View>

        <View className="gap-2">
          <SectionTitle title={t('settings:more.preferences')} variant="overline" />
          <ListGroup>
            <ListRow
              icon="bell"
              title={t('settings:more.reminders')}
              value={preferencesQuery.data?.reminderTime}
              onPress={() => router.push('/profile/reminders')}
            />
            <ListDivider />
            <ListRow
              icon="moon"
              title={t('settings:more.appearance')}
              value={themePreferenceLabel(themePreference)}
              onPress={() => setAppearanceVisible(true)}
            />
            <ListDivider />
            <ListRow
              icon="text"
              title={t('common:language.title')}
              value={t(`common:language.${localePreference}`)}
              onPress={() => setLanguageVisible(true)}
            />
            <ListDivider />
            <ListRow
              icon="delete"
              title={t('settings:more.trash')}
              onPress={() => router.push('/trash')}
            />
          </ListGroup>
        </View>

        <View className="gap-2">
          <SectionTitle title={t('settings:more.support')} variant="overline" />
          <ListGroup>
            <ListRow
              icon="help"
              title={t('settings:more.help')}
              onPress={() =>
                void openUrl(
                  `mailto:${links.supportEmail}?subject=${encodeURIComponent(t('settings:more.helpMailSubject'))}`,
                )
              }
            />
            <ListDivider />
            <ListRow
              icon="lock"
              title={t('settings:more.privacyPolicy')}
              onPress={() => void openUrl(links.privacyPolicy)}
            />
          </ListGroup>
        </View>

        <Text className="pt-1 text-center font-sans text-xs text-muted-foreground-3">
          {appVersionLabel()}
        </Text>
      </ScrollView>

      <AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />
      <LanguageSheet visible={languageVisible} onClose={() => setLanguageVisible(false)} />
    </Screen>
  );
}
