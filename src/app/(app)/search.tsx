import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from 'react-native';

import { AskBibiRow } from '@/features/assistant/components/ask-bibi-row';
import { CommandBar } from '@/features/command/components/command-bar';
import { CommandInput } from '@/features/command/components/command-field';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { RecentSearches } from '@/features/nodes/components/recent-searches';
import { SearchResultRow } from '@/features/nodes/components/search-result-row';
import { SearchScopes } from '@/features/nodes/components/search-scopes';
import { useSearch } from '@/features/nodes/hooks/use-search';
import { nodeLocationLabel } from '@/features/nodes/services/node-location';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { TopBar } from '@/shared/components/ui/top-bar';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';

const MAX_QUERY_LENGTH = 200;

export default function SearchScreen() {
  const { t } = useTranslation(['nodes', 'assistant', 'common']);
  const search = useSearch();
  const addMenu = useAddMenu();
  const keyboardVisible = useKeyboardVisible();
  const {
    clearRecent,
    createFromQuery,
    environments,
    forgetSearch,
    isSearching,
    nodeActionsSheet,
    nodeIndex,
    nodeMenu,
    openResult,
    query,
    recent,
    results,
    scopeId,
    searchedOnDevice,
    searchQuery,
    setQuery,
    setText,
    text,
    total,
  } = search;
  const hasResults = query.length > 0 && !isSearching && !searchQuery.isError && results.length > 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background">
      <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <TopBar title={t('nodes:search.title')} />
        <FlatList
          contentContainerClassName="grow gap-1 px-4 pb-6 pt-1"
          data={isSearching ? [] : results}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          keyExtractor={(node) => node.id}
          renderItem={({ item }) => (
            <SearchResultRow
              highlight={query}
              location={[nodeLocationLabel(item, nodeIndex), item.description]
                .filter(Boolean)
                .join(' · ')}
              menu={nodeMenu(item)}
              node={item}
              onPress={() => openResult(item)}
            />
          )}
          ListHeaderComponent={
            <View className="gap-4 pb-1">
              <SearchScopes
                environments={environments}
                scopeId={scopeId}
                onSelect={search.setScopeId}
              />
              {hasResults ? (
                <Text className="px-2 font-sans text-footnote text-muted-foreground">
                  {t('nodes:search.resultCount', { count: total, query })}
                </Text>
              ) : null}
              {query.length > 0 && !isSearching && searchedOnDevice ? (
                <Text className="px-2 font-sans text-footnote text-muted-foreground">
                  {t('nodes:search.deviceResults')}
                </Text>
              ) : null}
              {query.length === 0 ? (
                <RecentSearches
                  clearRecent={clearRecent}
                  forgetSearch={forgetSearch}
                  recent={recent}
                  setQuery={setQuery}
                  setText={setText}
                />
              ) : null}
            </View>
          }
          ListFooterComponent={
            hasResults ? (
              <View className="gap-1">
                <View className="mx-2 my-2.5 h-px bg-border-soft" />
                <AskBibiRow query={query} onPress={() => askBibi(query)} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            query.length === 0 ? undefined : (
              <CenteredInView>
                {isSearching ? (
                  <LoadingState label={t('nodes:search.searching')} />
                ) : searchQuery.isError ? (
                  <ErrorState
                    error={searchQuery.error}
                    onRetry={() => void searchQuery.refetch()}
                  />
                ) : (
                  <EmptyState
                    actionLabel={t('assistant:ask.title')}
                    description={t('nodes:search.emptyDescription')}
                    illustration="nada-encontrado"
                    secondaryAction={{
                      label: t('nodes:search.createAction', { query }),
                      onPress: createFromQuery,
                    }}
                    title={t('nodes:search.emptyTitle', { query })}
                    onAction={() => askBibi(query)}
                  />
                )}
              </CenteredInView>
            )
          }
        />
        <CommandBar keyboardVisible={keyboardVisible}>
          <CommandInput
            autoFocus
            autoCapitalize="none"
            maxLength={MAX_QUERY_LENGTH}
            submitLabel={t('assistant:ask.title')}
            value={text}
            onAdd={addMenu.open}
            onChangeText={setText}
            onSubmit={() => askBibi(text)}
            onVoice={() => router.push('/voice')}
          />
        </CommandBar>
        {nodeActionsSheet}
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
