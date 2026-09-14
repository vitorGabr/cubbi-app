import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { nativeIcons } from '@/shared/components/ui/native-icons';
import { fonts } from '@/shared/design/theme';
import { useColors } from '@/shared/hooks/use-colors';

export default function TabsLayout() {
  const colors = useColors();

  return (
    <NativeTabs labelStyle={{ fontFamily: fonts.semibold }} tintColor={colors.primary}>
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon
          renderingMode="template"
          src={{ default: nativeIcons.home, selected: nativeIcons['home-selected'] }}
        />
        <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {/* `disabled` impede a troca de aba, mas o toque ainda dispara `tabPress`. */}
      <NativeTabs.Trigger disabled listeners={{ tabPress: openCreateItem }} name="add">
        <NativeTabs.Trigger.Icon renderingMode="original" src={nativeIcons['add-tab']} />
        <NativeTabs.Trigger.Label>Adicionar</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon
          renderingMode="template"
          src={{ default: nativeIcons.more, selected: nativeIcons['more-selected'] }}
        />
        <NativeTabs.Trigger.Label>Mais</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function openCreateItem(): void {
  router.push('/nodes/create');
}
