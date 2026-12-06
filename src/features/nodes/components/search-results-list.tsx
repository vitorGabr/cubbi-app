import { useTranslation } from 'react-i18next';
import { FlatList, Text, View } from 'react-native';

import { AskBibiRow } from '@/features/assistant/components/ask-bibi-row';
import { RecentSearches } from '@/features/nodes/components/recent-searches';
import { SearchResultRow } from '@/features/nodes/components/search-result-row';
import { SearchScopes } from '@/features/nodes/components/search-scopes';
import type { SearchState } from '@/features/nodes/hooks/use-search';
import { nodeLocationLabel } from '@/features/nodes/services/node-location';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';

type SearchResultsListProps = {
  search: SearchState;
  onAskBibi: (prompt: string) => void;
  onFillSearch: (term: string) => void;
  underNativeBars?: boolean;
};

export function SearchResultsList({
  search,
  onAskBibi,
  onFillSearch,
  underNativeBars = false,
}: SearchResultsListProps) {
  const { t } = useTranslation(['nodes', 'assistant']);
  const {
    clearRecent,
    createFromQuery,
    environments,
    forgetSearch,
    isSearching,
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
    total,
  } = search;
  const hasResults = query.length > 0 && !isSearching && !searchQuery.isError && results.length > 0;

  return (
    <FlatList
      automaticallyAdjustKeyboardInsets={underNativeBars}
      contentContainerClassName="grow gap-1 px-4 pb-6 pt-1"
      contentInsetAdjustmentBehavior={underNativeBars ? 'automatic' : 'never'}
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
              setText={onFillSearch}
            />
          ) : null}
        </View>
      }
      ListFooterComponent={
        hasResults ? (
          <View className="gap-1">
            <View className="mx-2 my-2.5 h-px bg-border-soft" />
            <AskBibiRow query={query} onPress={() => onAskBibi(query)} />
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        query.length === 0 ? undefined : (
          <CenteredInView>
            {isSearching ? (
              <LoadingState label={t('nodes:search.searching')} />
            ) : searchQuery.isError ? (
              <ErrorState error={searchQuery.error} onRetry={() => void searchQuery.refetch()} />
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
                onAction={() => onAskBibi(query)}
              />
            )}
          </CenteredInView>
        )
      }
    />
  );
}
