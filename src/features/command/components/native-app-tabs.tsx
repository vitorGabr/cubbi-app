import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';

import { CommandAccessory } from '@/features/command/components/command-field';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';

export function NativeAppTabs() {
  const { t } = useTranslation('nodes');
  const addMenu = useAddMenu();
  const tintColor = useCSSVariable('--color-primary') as string;

  return (
    <>
      <NativeTabs minimizeBehavior="onScrollDown" tintColor={tintColor}>
        <NativeTabs.BottomAccessory>
          <TabsAccessory onAdd={addMenu.open} />
        </NativeTabs.BottomAccessory>
        <NativeTabs.Trigger name="(home)">
          <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} />
          <NativeTabs.Trigger.Label hidden>{t('tabs.home')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="share">
          <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} />
          <NativeTabs.Trigger.Label hidden>{t('tabs.share')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Icon
            sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }}
          />
          <NativeTabs.Trigger.Label hidden>{t('tabs.more')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
      {addMenu.sheets}
    </>
  );
}

function TabsAccessory({ onAdd }: { onAdd: () => void }) {
  const placement = NativeTabs.BottomAccessory.usePlacement();

  return (
    <CommandAccessory
      compact={placement === 'inline'}
      onAdd={onAdd}
      onOpen={openSearch}
      onVoice={openVoice}
    />
  );
}

function openSearch(): void {
  router.push('/search');
}

function openVoice(): void {
  router.push('/voice');
}
