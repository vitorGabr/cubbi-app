import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { TabDock } from '@/features/command/components/tab-dock';
import { TabDockInsetContext } from '@/features/command/components/tab-dock-inset';
import { APP_TABS } from '@/features/command/services/tabs';

const HIDDEN_TAB_LIST = { display: 'none' } as const;

export default function TabsLayout() {
  const [dockHeight, setDockHeight] = useState(0);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background">
      <TabDockInsetContext value={dockHeight}>
        <Tabs>
          <TabSlot />
          <TabDock onHeightChange={setDockHeight} />
          <TabList style={HIDDEN_TAB_LIST}>
            {APP_TABS.map((tab) => (
              <TabTrigger href={tab.href} key={tab.name} name={tab.name} />
            ))}
          </TabList>
        </Tabs>
      </TabDockInsetContext>
    </KeyboardAvoidingView>
  );
}
