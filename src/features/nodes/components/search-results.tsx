import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Text, View } from 'react-native';

import { RecentSearches } from '@/features/nodes/components/recent-searches';
import { SearchResultCard } from '@/features/nodes/components/search-result-card';
import type { SearchState } from '@/features/nodes/hooks/use-search';
import { nodeLocationLabel } from '@/features/nodes/services/node-location';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { LoadingState } from '@/shared/components/feedback/loading-state';

type SearchResultsProps = SearchState & {
  header?: ReactNode;
};

export function SearchResults({
  clearRecent,
  createFromQuery,
  forgetSearch,
  header,
  isSearching,
  nodeIndex,
  nodeMenu,
  openResult,
  query,
  recent,
  results,
  searchedOnDevice,
  searchQuery,
  setQuery,
  setText,
  total,
}: SearchResultsProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const recentList = (
    <RecentSearches
      clearRecent={clearRecent}
      forgetSearch={forgetSearch}
      recent={recent}
      setQuery={setQuery}
      setText={setText}
    />
  );
  return (
    <FlatList
      contentContainerClassName="grow gap-2.5 px-5 pb-10 pt-2"
      contentInsetAdjustmentBehavior="automatic"
      data={isSearching ? [] : results}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      keyExtractor={(node) => node.id}
      renderItem={({ item }) => (
        <SearchResultCard
          highlight={query}
          location={[nodeLocationLabel(item, nodeIndex), item.description]
            .filter(Boolean)
            .join(' · ')}
          node={item}
          menu={nodeMenu(item)}
          onPress={() => openResult(item)}
        />
      )}
      ListHeaderComponent={
        <View className="gap-4">
          {header}
          {query.length > 0 && !isSearching && !searchQuery.isError && results.length > 0 ? (
            <Text className="font-sans-semibold text-footnote text-muted-foreground">
              {t('nodes:search.resultCount', { count: total })}
            </Text>
          ) : null}
          {query.length > 0 && !isSearching && searchedOnDevice ? (
            <Text className="font-sans text-footnote text-muted-foreground">
              {t('nodes:search.deviceResults')}
            </Text>
          ) : null}
          {query.length === 0 ? recentList : null}
        </View>
      }
      ListFooterComponent={query.length > 0 && results.length > 0 ? recentList : null}
      ListEmptyComponent={
        query.length === 0 ? null : (
          <CenteredInView>
            {isSearching ? (
              <LoadingState label={t('nodes:search.searching')} />
            ) : searchQuery.isError ? (
              <ErrorState error={searchQuery.error} onRetry={() => void searchQuery.refetch()} />
            ) : (
              <EmptyState
                actionIcon="add"
                actionLabel={t('nodes:search.createAction', { query })}
                description={t('nodes:search.emptyDescription', { query })}
                icon3d="caixa-com-lupa"
                title={t('nodes:search.emptyTitle')}
                onAction={createFromQuery}
              />
            )}
          </CenteredInView>
        )
      }
    />
  );
}
