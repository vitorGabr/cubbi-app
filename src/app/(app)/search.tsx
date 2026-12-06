import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';

import { CommandBar } from '@/features/command/components/command-bar';
import { CommandInput } from '@/features/command/components/command-field';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { SearchResultsList } from '@/features/nodes/components/search-results-list';
import { useSearch } from '@/features/nodes/hooks/use-search';
import { Screen } from '@/shared/components/ui/screen';
import { TopBar } from '@/shared/components/ui/top-bar';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';
import { supportsLiquidGlass } from '@/shared/lib/native-header';

const MAX_QUERY_LENGTH = 200;

export default function SearchScreen() {
  return supportsLiquidGlass ? <NativeSearchScreen /> : <ClassicSearchScreen />;
}

function NativeSearchScreen() {
  const { t } = useTranslation(['nodes']);
  const search = useSearch();
  const addMenu = useAddMenu();
  const searchBar = useRef<SearchBarCommands>(null);

  function fillSearch(term: string): void {
    search.setText(term);
    searchBar.current?.setText(term);
  }

  return (
    <Screen contentClassName="px-0">
      <StatusBar style="auto" />
      <Stack.Screen options={{ title: t('nodes:search.title') }} />
      <Stack.SearchBar
        autoCapitalize="none"
        autoFocus
        hideWhenScrolling={false}
        placeholder={t('nodes:commandBar.placeholder')}
        ref={searchBar}
        onChangeText={(event) => search.setText(event.nativeEvent.text.slice(0, MAX_QUERY_LENGTH))}
        onSearchButtonPress={(event) => askBibi(event.nativeEvent.text)}
      />
      <Stack.Toolbar placement="bottom">
        <Stack.Toolbar.Button
          accessibilityLabel={t('nodes:commandBar.add')}
          icon="plus"
          onPress={addMenu.open}
        />
        <Stack.Toolbar.SearchBarSlot />
        <Stack.Toolbar.Button
          accessibilityLabel={t('nodes:commandBar.voice')}
          icon="mic"
          onPress={openVoice}
        />
      </Stack.Toolbar>
      <SearchResultsList
        underNativeBars
        search={search}
        onAskBibi={askBibi}
        onFillSearch={fillSearch}
      />
      {search.nodeActionsSheet}
      {addMenu.sheets}
    </Screen>
  );
}

function ClassicSearchScreen() {
  const { t } = useTranslation(['nodes', 'assistant']);
  const search = useSearch();
  const addMenu = useAddMenu();
  const keyboardVisible = useKeyboardVisible();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background">
      <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <TopBar title={t('nodes:search.title')} />
        <SearchResultsList search={search} onAskBibi={askBibi} onFillSearch={search.setText} />
        <CommandBar keyboardVisible={keyboardVisible}>
          <CommandInput
            autoFocus
            autoCapitalize="none"
            maxLength={MAX_QUERY_LENGTH}
            submitLabel={t('assistant:ask.title')}
            value={search.text}
            onAdd={addMenu.open}
            onChangeText={search.setText}
            onSubmit={() => askBibi(search.text)}
            onVoice={openVoice}
          />
        </CommandBar>
        {search.nodeActionsSheet}
      </Screen>
      {addMenu.sheets}
    </KeyboardAvoidingView>
  );
}

function askBibi(prompt: string): void {
  const term = prompt.trim();
  if (!term) return;
  router.push({ pathname: '/assistant', params: { prompt: term } });
}

function openVoice(): void {
  router.push('/voice');
}
