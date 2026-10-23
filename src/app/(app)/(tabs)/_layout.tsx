import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';

import { fonts } from '@/shared/design/theme';
import { supportsLiquidGlass } from '@/shared/lib/native-header';

const ADD_TAB = 'add';

export default function TabsLayout() {
  const { t } = useTranslation('nodes');
  const primaryColor = useCSSVariable('--color-primary') as string;
  const addLabel = t('tabs.add');

  const addTrigger = (
    <NativeTabs.Trigger
      accessibilityLabel={addLabel}
      disabled
      listeners={{ tabPress: openCreateItem }}
      name={ADD_TAB}
      role={supportsLiquidGlass ? 'search' : undefined}
      unstable_nativeProps={supportsLiquidGlass ? { ios: { role: 'search' } } : undefined}>
      <NativeTabs.Trigger.Icon md="add_circle" sf="plus" />
      <NativeTabs.Trigger.Label>{addLabel}</NativeTabs.Trigger.Label>
    </NativeTabs.Trigger>
  );

  return (
    <NativeTabs
      labelStyle={{ fontFamily: fonts.semibold }}
      tintColor={primaryColor}
      unstable_nativeProps={
        supportsLiquidGlass ? { ios: { prominentScreenKey: ADD_TAB } } : undefined
      }>
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon md="home" sf={{ default: 'house', selected: 'house.fill' }} />
        <NativeTabs.Trigger.Label>{t('tabs.home')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="share">
        <NativeTabs.Trigger.Icon
          md="group"
          sf={{ default: 'person.2', selected: 'person.2.fill' }}
        />
        <NativeTabs.Trigger.Label>{t('tabs.share')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {supportsLiquidGlass ? null : addTrigger}

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon
          md="more_horiz"
          sf={{ default: 'ellipsis.circle', selected: 'ellipsis.circle.fill' }}
        />
        <NativeTabs.Trigger.Label>{t('tabs.more')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {supportsLiquidGlass ? addTrigger : null}
    </NativeTabs>
  );
}

function openCreateItem(): void {
  router.push('/nodes/create');
}
