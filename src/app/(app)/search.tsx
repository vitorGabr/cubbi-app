import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from 'react-native';

import { AskBibiRow } from '@/features/assistant/components/ask-bibi-row';
import { openAssistant } from '@/features/assistant/services/open-assistant';
import { CommandDock } from '@/features/command/components/command-dock';
import { CommandInput } from '@/features/command/components/command-field';
import { useAddFlow } from '@/features/command/hooks/use-add-flow';
import { RecentSearches } from '@/features/nodes/components/recent-searches';
import { SearchResultRow } from '@/features/nodes/components/search-result-row';
import { SearchScopes } from '@/features/nodes/components/search-scopes';
import { useSearch } from '@/features/nodes/hooks/use-search';
import { nodeLocationLabel } from '@/features/nodes/services/node-location';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { BackHeader } from '@/shared/components/ui/back-header';
import { Screen } from '@/shared/components/ui/screen';

const EMPTY_ART_SIZE = 180;

export default function SearchScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const search = useSearch();
  const addFlow = useAddFlow();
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

  function askBibi(): void {
    const question = text.trim() || query;
    if (question) {
      search.rememberSearch(question);
      openAssistant(question);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background">
      <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <BackHeader title={t('nodes:search.title')} />
        <FlatList
          contentContainerClassName="grow gap-1 px-6 pb-4 pt-4"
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
                <Text className="font-sans text-footnote text-muted-foreground">
                  {t('nodes:search.resultCount', { count: total, query })}
                </Text>
              ) : null}
              {query.length > 0 && !isSearching && searchedOnDevice ? (
                <Text className="font-sans text-footnote text-muted-foreground">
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
                <View className="my-2.5 h-px bg-border" />
                <AskBibiRow query={query} onPress={askBibi} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            query.length === 0 ? undefined : (
              <View className="flex-1">
                {isSearching ? (
                  <LoadingState label={t('nodes:search.searching')} />
                ) : searchQuery.isError ? (
                  <ErrorState
                    error={searchQuery.error}
                    onRetry={() => void searchQuery.refetch()}
                  />
                ) : (
                  <EmptyState
                    actionLabel={t('nodes:search.askBibi')}
                    artSize={EMPTY_ART_SIZE}
                    description={t('nodes:search.emptyDescription')}
                    illustration="nada-encontrado"
                    secondaryActionLabel={t('nodes:search.createAction', { query })}
                    title={t('nodes:search.emptyTitle', { query })}
                    onAction={askBibi}
                    onSecondaryAction={createFromQuery}
                  />
                )}
              </View>
            )
          }
        />
        <CommandDock>
          <CommandInput
            autoFocus
            value={text}
            onAdd={addFlow.open}
            onChangeText={setText}
            onSubmit={askBibi}
            onVoice={() => router.push('/voice')}
          />
        </CommandDock>
        {nodeActionsSheet}
        {addFlow.sheets}
      </Screen>
    </KeyboardAvoidingView>
  );
}
