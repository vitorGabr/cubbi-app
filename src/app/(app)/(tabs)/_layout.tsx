import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';

import { fonts } from '@/shared/design/theme';
import { supportsLiquidGlass } from '@/shared/lib/native-header';

export default function TabsLayout() {
  const { t } = useTranslation(['nodes', 'ui', 'common']);
  const primaryColor = useCSSVariable('--color-primary') as string;
  const addLabel = t('nodes:tabs.add');

  const addTrigger = (
    <NativeTabs.Trigger
      accessibilityLabel={addLabel}
      disabled
      listeners={{ tabPress: openCreateItem }}
      name="add"
      role={supportsLiquidGlass ? 'search' : undefined}>
      <NativeTabs.Trigger.Icon md="add_circle" sf="plus" />
      <NativeTabs.Trigger.Label>{addLabel}</NativeTabs.Trigger.Label>
    </NativeTabs.Trigger>
  );

  return (
    <NativeTabs labelStyle={{ fontFamily: fonts.semibold }} tintColor={primaryColor}>
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon md="home" sf={{ default: 'house', selected: 'house.fill' }} />
        <NativeTabs.Trigger.Label>{t('nodes:tabs.home')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="environments">
        <NativeTabs.Trigger.Icon
          md="grid_view"
          sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }}
        />
        <NativeTabs.Trigger.Label>{t('nodes:tabs.environments')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="share">
        <NativeTabs.Trigger.Icon
          md="group"
          sf={{ default: 'person.2', selected: 'person.2.fill' }}
        />
        <NativeTabs.Trigger.Label>{t('ui:tabBar.share')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {supportsLiquidGlass ? null : addTrigger}

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon
          md="more_horiz"
          sf={{ default: 'ellipsis.circle', selected: 'ellipsis.circle.fill' }}
        />
        <NativeTabs.Trigger.Label>{t('nodes:tabs.more')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {supportsLiquidGlass ? addTrigger : null}
    </NativeTabs>
  );
}

function openCreateItem(): void {
  router.push('/nodes/create');
}
