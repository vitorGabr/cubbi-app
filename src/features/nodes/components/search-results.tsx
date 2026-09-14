import type { ReactNode } from 'react';
import { FlatList, Text, View } from 'react-native';

import { RecentSearches } from '@/features/nodes/components/recent-searches';
import { SearchResultCard } from '@/features/nodes/components/search-result-card';
import type { SearchState } from '@/features/nodes/hooks/use-search';
import { nodeLocationLabel } from '@/features/nodes/services/node-location';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';

type SearchResultsProps = SearchState & {
  /** Conteúdo acima dos resultados; rola junto para ficar abaixo do header nativo no iOS. */
  header?: ReactNode;
};

export function SearchResults({
  clearRecent,
  createFromQuery,
  forgetSearch,
  header,
  isSearching,
  nodeIndex,
  openNodeActions,
  openResult,
  query,
  recent,
  results,
  searchQuery,
  setQuery,
  setText,
  total,
}: SearchResultsProps) {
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
          onLongPress={() => openNodeActions(item)}
          onPress={() => openResult(item)}
        />
      )}
      ListHeaderComponent={
        <View className="gap-4">
          {header}
          {query.length > 0 && !isSearching && !searchQuery.isError && results.length > 0 ? (
            <Text className="font-sans-semibold text-[13px] text-muted-foreground">
              {total} {total === 1 ? 'resultado' : 'resultados'}
            </Text>
          ) : null}
        </View>
      }
      ListFooterComponent={query.length === 0 || results.length > 0 ? recentList : null}
      ListEmptyComponent={
        isSearching ? (
          <LoadingState label="Procurando..." />
        ) : query.length === 0 ? null : searchQuery.isError ? (
          <ErrorState error={searchQuery.error} onRetry={() => void searchQuery.refetch()} />
        ) : (
          <EmptyState
            actionIcon="add"
            actionLabel={`Cadastrar “${query}”`}
            description={`Nenhum item com “${query}”. Confira a escrita ou cadastre agora para não perder de novo.`}
            icon3d="caixa-com-lupa"
            title="Nada encontrado"
            onAction={createFromQuery}
          />
        )
      }
    />
  );
}
