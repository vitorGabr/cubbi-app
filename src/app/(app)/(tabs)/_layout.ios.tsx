import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { colors, fonts } from '@/shared/design/theme';

const labelFontSize = 12;

export default function TabsLayout() {
  return (
    <NativeTabs
      iconColor={{ default: colors.mutedForeground3, selected: colors.primary }}
      labelStyle={{
        default: {
          fontFamily: fonts.semibold,
          fontSize: labelFontSize,
          color: colors.mutedForeground3,
        },
        selected: { fontFamily: fonts.bold, fontSize: labelFontSize, color: colors.primary },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} />
        <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="places">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }}
        />
        <NativeTabs.Trigger.Label>Espaços</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
        />
        <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search" role="search">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
