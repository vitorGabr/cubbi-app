import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { AppearanceSheet } from '@/features/appearance/components/appearance-sheet';
import { useThemePreference } from '@/features/appearance/hooks/use-theme-preference';
import { themePreferenceLabels } from '@/features/appearance/services/theme-preference';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { useReminderPreferencesQuery } from '@/features/reminders/hooks/use-reminder-query';
import { PlanUsageCard } from '@/features/subscriptions/components/plan-usage-card';
import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import { useMeQuery } from '@/features/users/hooks/use-me-query';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Avatar } from '@/shared/components/ui/avatar';
import { Card } from '@/shared/components/ui/card';
import { ListDivider, ListGroup, ListRow } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { links } from '@/shared/config/links';
import { appVersionLabel } from '@/shared/lib/app-version';
import { openUrl } from '@/shared/lib/open-url';

const RECENT_FETCH_LIMIT = 100;

export default function MoreScreen() {
  const { session } = useAuthSession();
  const meQuery = useMeQuery();
  const rootsQuery = useRootNodesQuery();
  const recentQuery = useRecentNodesQuery(RECENT_FETCH_LIMIT);
  const subscriptionQuery = useSubscriptionQuery();
  const planAccess = usePlanAccess();
  const preferencesQuery = useReminderPreferencesQuery();
  const [themePreference] = useThemePreference();
  const [appearanceVisible, setAppearanceVisible] = useState(false);

  const name = session?.user.name || meQuery.data?.name || 'Usuário';
  const email = meQuery.data?.email ?? session?.user.email ?? '';
  const environmentsCount = rootsQuery.data?.length;

  const itemsCount =
    subscriptionQuery.data !== undefined && environmentsCount !== undefined
      ? Math.max(subscriptionQuery.data.usage.nodes - environmentsCount, 0)
      : recentQuery.data?.filter((node) => !isEnvironment(node)).length;

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Mais" variant="plain" />

        <Card
          accessibilityLabel="Abrir perfil"
          className="flex-row items-center gap-3.5 rounded-2xl px-4 py-3.5"
          onPress={() => router.push('/profile')}>
          <Avatar imageUri={meQuery.data?.image} name={name} size="md" />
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
          <SectionTitle title="Organização" variant="overline" />
          <ListGroup>
            <ListRow
              icon3d="sofa"
              title="Meus ambientes"
              value={environmentsCount !== undefined ? String(environmentsCount) : undefined}
              onPress={() => router.push('/environments')}
            />
            <ListDivider />
            <ListRow
              icon3d="etiqueta"
              title="Todos os itens"
              value={itemsCount !== undefined ? String(itemsCount) : undefined}
              onPress={() => router.push('/items')}
            />
          </ListGroup>
        </View>

        <View className="gap-2">
          <SectionTitle title="Preferências" variant="overline" />
          <ListGroup>
            <ListRow
              icon="bell"
              title="Lembretes"
              value={preferencesQuery.data?.reminderTime}
              onPress={() => router.push('/profile/reminders')}
            />
            <ListDivider />
            <ListRow
              icon="moon"
              title="Aparência"
              value={themePreferenceLabels[themePreference]}
              onPress={() => setAppearanceVisible(true)}
            />
            <ListDivider />
            <ListRow icon="delete" title="Lixeira" onPress={() => router.push('/trash')} />
          </ListGroup>
        </View>

        <View className="gap-2">
          <SectionTitle title="Suporte" variant="overline" />
          <ListGroup>
            <ListRow
              icon="help"
              title="Ajuda"
              onPress={() =>
                void openUrl(`mailto:${links.supportEmail}?subject=Ajuda%20Onde%20T%C3%A1`)
              }
            />
            <ListDivider />
            <ListRow
              icon="lock"
              title="Política de privacidade"
              onPress={() => void openUrl(links.privacyPolicy)}
            />
          </ListGroup>
        </View>

        <Text className="pt-1 text-center font-sans text-xs text-muted-foreground-3">
          {appVersionLabel()}
        </Text>
      </ScrollView>

      <AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />
    </Screen>
  );
}
