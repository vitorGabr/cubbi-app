import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { FlatList, Text, View } from 'react-native';

import { RecentSearches } from '@/features/nodes/components/recent-searches';
import { SearchHeader } from '@/features/nodes/components/search-header';
import { SearchResultCard } from '@/features/nodes/components/search-result-card';
import { SearchScopes } from '@/features/nodes/components/search-scopes';
import { useSearch } from '@/features/nodes/hooks/use-search';
import { nodeLocationLabel } from '@/features/nodes/services/node-location';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';

export default function SearchScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const search = useSearch();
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
    total,
  } = search;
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
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <SearchHeader {...search} />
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
            <SearchScopes
              environments={environments}
              scopeId={scopeId}
              onSelect={search.setScopeId}
            />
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
        ListFooterComponent={query.length > 0 && results.length > 0 ? recentList : undefined}
        ListEmptyComponent={
          query.length === 0 ? undefined : (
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
                  illustration="nada-encontrado"
                  title={t('nodes:search.emptyTitle')}
                  onAction={createFromQuery}
                />
              )}
            </CenteredInView>
          )
        }
      />
      {nodeActionsSheet}
    </Screen>
  );
}
