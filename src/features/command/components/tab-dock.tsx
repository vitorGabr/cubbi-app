import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { processColor, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

import { CommandInput } from '@/features/command/components/command-field';
import { NativeSearchBar } from '@/features/command/components/native-search-bar';
import { NativeTabRail } from '@/features/command/components/native-tab-rail';
import { TabRail } from '@/features/command/components/tab-rail';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { hasNativeGlassDock } from '@/features/command/native/cubbi-glass-dock';
import { SEARCH_QUERY_MAX_LENGTH } from '@/features/nodes/services/search-query';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';

const HOME_INDICATOR_OVERLAP = 8;
const MIN_BOTTOM_PADDING = 12;
const KEYBOARD_BOTTOM_PADDING = 8;

type TabDockProps = {
  onHeightChange: (height: number) => void;
};

export function TabDock({ onHeightChange }: TabDockProps) {
  const { t } = useTranslation('nodes');
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const addMenu = useAddMenu();
  const [text, setText] = useState('');
  const background = useCSSVariable('--color-background') ?? '#ffffff';
  const color = processColor(background);
  const rgb =
    typeof color === 'number'
      ? `${(color >>> 16) & 255}, ${(color >>> 8) & 255}, ${color & 255}`
      : '255, 255, 255';
  const paddingBottom = keyboardVisible
    ? KEYBOARD_BOTTOM_PADDING
    : Math.max(insets.bottom - HOME_INDICATOR_OVERLAP, MIN_BOTTOM_PADDING);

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
      <LinearGradient
        colors={[`rgba(${rgb}, 0)`, `rgba(${rgb}, 0.94)`, background]}
        locations={[0, 0.42, 1]}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { top: -24 }]}
      />
      <View
        className="w-full max-w-2xl gap-2.5 self-center px-5 pt-2"
        pointerEvents="box-none"
        style={{ paddingBottom }}>
        {hasNativeGlassDock ? (
          <NativeSearchBar
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            submitLabel={t('search.title')}
            value={text}
            onAdd={addMenu.open}
            onChangeText={setText}
            onSubmit={search}
            onVoice={openVoice}
          />
        ) : (
          <CommandInput
            compact
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            submitLabel={t('search.title')}
            value={text}
            onAdd={addMenu.open}
            onChangeText={setText}
            onSubmit={search}
            onVoice={openVoice}
          />
        )}
        {keyboardVisible ? null : (
          <View className="items-center" pointerEvents="box-none">
            {hasNativeGlassDock ? <NativeTabRail /> : <TabRail />}
          </View>
        )}
      </View>
      {addMenu.sheets}
    </View>
  );
}

function openVoice(): void {
  router.push('/voice');
}
