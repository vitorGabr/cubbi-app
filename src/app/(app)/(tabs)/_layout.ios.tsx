import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';

import { nativeIcons } from '@/shared/components/ui/native-icons';
import { fonts } from '@/shared/design/theme';

export default function TabsLayout() {
  const { t } = useTranslation(['nodes', 'ui', 'common']);
  const primaryColor = useCSSVariable('--color-primary') as string;

  return (
    <NativeTabs labelStyle={{ fontFamily: fonts.semibold }} tintColor={primaryColor}>
      {/* Os ícones das abas são desenhos de uma cor só: em `template` o iOS aplica o
          `tintColor` da aba ativa e o cinza do sistema nas demais. */}
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon renderingMode="template" src={nativeIcons['nav-home']} />
        <NativeTabs.Trigger.Label>{t('nodes:tabs.home')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="share">
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} />
        <NativeTabs.Trigger.Label>{t('ui:tabBar.share')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {/* `disabled` impede a troca de aba, mas o toque ainda dispara `tabPress`. */}
      <NativeTabs.Trigger disabled listeners={{ tabPress: openCreateItem }} name="add">
        <NativeTabs.Trigger.Icon renderingMode="original" src={nativeIcons['nav-add']} />
        <NativeTabs.Trigger.Label>{t('nodes:tabs.add')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon renderingMode="template" src={nativeIcons['nav-more']} />
        <NativeTabs.Trigger.Label>{t('nodes:tabs.more')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function openCreateItem(): void {
  router.push('/nodes/create');
}
