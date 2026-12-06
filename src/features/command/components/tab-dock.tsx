import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CommandInput } from '@/features/command/components/command-field';
import { TabRail } from '@/features/command/components/tab-rail';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { SEARCH_QUERY_MAX_LENGTH } from '@/features/nodes/services/search-query';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';

const MIN_BOTTOM_PADDING = 12;

type TabDockProps = {
  onHeightChange: (height: number) => void;
};

export function TabDock({ onHeightChange }: TabDockProps) {
  const { t } = useTranslation('nodes');
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const addMenu = useAddMenu();
  const [text, setText] = useState('');

  function search(): void {
    const term = text.trim();
    if (!term) return;
    setText('');
    router.push({ pathname: '/search', params: { q: term } });
  }

  return (
    <View
      className="absolute inset-x-0 bottom-0"
      pointerEvents="box-none"
      onLayout={(event) => onHeightChange(event.nativeEvent.layout.height)}>
      <View className="w-full max-w-2xl self-center px-4 pb-2" pointerEvents="box-none">
        <CommandInput
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          submitLabel={t('search.title')}
          value={text}
          onAdd={addMenu.open}
          onChangeText={setText}
          onSubmit={search}
          onVoice={openVoice}
        />
      </View>
      {keyboardVisible ? null : (
        <View
          className="bg-background pt-1"
          style={{ paddingBottom: Math.max(insets.bottom, MIN_BOTTOM_PADDING) }}>
          <TabRail />
        </View>
      )}
      {addMenu.sheets}
    </View>
  );
}

function openVoice(): void {
  router.push('/voice');
}
