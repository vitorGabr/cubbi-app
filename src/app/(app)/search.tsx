import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { CommandBar } from '@/features/command/components/command-bar';
import { CommandInput } from '@/features/command/components/command-field';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { SearchResultsList } from '@/features/nodes/components/search-results-list';
import { useSearch } from '@/features/nodes/hooks/use-search';
import { SEARCH_QUERY_MAX_LENGTH } from '@/features/nodes/services/search-query';
import { Screen } from '@/shared/components/ui/screen';
import { TopBar } from '@/shared/components/ui/top-bar';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';

export default function SearchScreen() {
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
            maxLength={SEARCH_QUERY_MAX_LENGTH}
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
