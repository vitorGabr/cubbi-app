import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { SearchResultCard } from '@/features/nodes/components/search-result-card';
import { nodeSearchQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import { pushRecentSearch, removeRecentSearch } from '@/features/nodes/services/recent-searches';
import {
  loadRecentSearches,
  saveRecentSearches,
} from '@/features/nodes/services/recent-searches-storage';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { colors } from '@/shared/design/theme';

const SEARCH_DEBOUNCE_MS = 300;
const MAX_QUERY_LENGTH = 200;

export default function SearchScreen() {
  const search = useSearch();
  const { environments, nodeActionsSheet, scopeId } = search;

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <SearchHeader {...search} />
      <SearchScopes environments={environments} scopeId={scopeId} onSelect={search.setScopeId} />
      <SearchResults {...search} />
      {nodeActionsSheet}
    </Screen>
  );
}

function useSearch() {
  const params = useLocalSearchParams<{ 'root-id'?: string }>();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');

  const [scopeId, setScopeId] = useState(params['root-id'] ?? '');
  const [recent, setRecent] = useState<string[]>([]);

  const rootsQuery = useRootNodesQuery();
  const searchQuery = useQuery(nodeSearchQueryOptions(query, scopeId || undefined));
  const { openNodeActions, nodeActionsSheet } = useNodeActions();

  useEffect(() => {
    let mounted = true;
    void loadRecentSearches().then((list) => {
      if (mounted) {
        setRecent(list);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => setQuery(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [text]);

  const environments = rootsQuery.data ?? [];
  const results = searchQuery.data?.data ?? [];
  const total = searchQuery.data?.meta.total ?? 0;
  const isTyping = text.trim() !== query;
  const isSearching = query.length > 0 && (isTyping || searchQuery.isPending);
  const nodeIndex = buildNodeIndex(environments, results);

  function rememberSearch(term: string): void {
    const next = pushRecentSearch(recent, term);
    setRecent(next);
    saveRecentSearches(next);
  }

  function forgetSearch(term: string): void {
    const next = removeRecentSearch(recent, term);
    setRecent(next);
    saveRecentSearches(next);
  }

  function clearRecent(): void {
    setRecent([]);
    saveRecentSearches([]);
  }

  function openResult(node: NodeListItem): void {
    rememberSearch(query);
    router.push(`/nodes/${node.id}`);
  }

  function createFromQuery(): void {
    router.push({ pathname: '/nodes/create', params: { parentId: scopeId, title: query } });
  }

  return {
    clearRecent,
    createFromQuery,
    environments,
    forgetSearch,
    isSearching,
    nodeActionsSheet,
    nodeIndex,
    openNodeActions,
    openResult,
    query,
    recent,
    rememberSearch,
    results,
    scopeId,
    searchQuery,
    setQuery,
    setScopeId,
    setText,
    text,
    total,
  };
}

type SearchState = ReturnType<typeof useSearch>;

function SearchHeader({
  rememberSearch,
  setQuery,
  setText,
  text,
}: Pick<SearchState, 'rememberSearch' | 'setQuery' | 'setText' | 'text'>) {
  return (
    <View className="flex-row items-center gap-2.5 px-5 pb-3 pt-2">
      <SearchBar
        autoFocus
        className="flex-1"
        maxLength={MAX_QUERY_LENGTH}
        placeholder="Buscar um item..."
        value={text}
        onChangeText={setText}
        onClear={() => setText('')}
        onSubmitEditing={() => {
          const term = text.trim();
          setQuery(term);
          if (term) {
            rememberSearch(term);
          }
        }}
      />
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()}>
        <Text className="font-sans-semibold text-[15px] text-primary">Cancelar</Text>
      </Pressable>
    </View>
  );
}

function SearchScopes({
  environments,
  scopeId,
  onSelect,
}: {
  environments: NodeListItem[];
  scopeId: string;
  onSelect: (id: string) => void;
}) {
  if (environments.length === 0) return null;
  return (
    <FlatList
      className="max-h-12"
      contentContainerClassName="gap-2 px-5"
      data={environments}
      extraData={scopeId}
      horizontal
      keyboardShouldPersistTaps="handled"
      keyExtractor={(environment) => environment.id}
      showsHorizontalScrollIndicator={false}
      ListHeaderComponent={
        <Chip label="Todos" selected={scopeId === ''} size="sm" onPress={() => onSelect('')} />
      }
      renderItem={({ item: environment }) => (
        <Chip
          label={environment.title}
          selected={scopeId === environment.id}
          size="sm"
          onPress={() => onSelect(environment.id)}
        />
      )}
    />
  );
}

function SearchResults({
  clearRecent,
  createFromQuery,
  forgetSearch,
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
}: SearchState) {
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
      contentContainerClassName="grow gap-2.5 px-5 pb-10 pt-4"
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
        query.length > 0 && !isSearching && !searchQuery.isError && results.length > 0 ? (
          <Text className="font-sans-semibold text-[13px] text-muted-foreground">
            {total} {total === 1 ? 'resultado' : 'resultados'}
          </Text>
        ) : null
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

function RecentSearches({
  clearRecent,
  forgetSearch,
  recent,
  setQuery,
  setText,
}: Pick<SearchState, 'clearRecent' | 'forgetSearch' | 'recent' | 'setQuery' | 'setText'>) {
  if (recent.length === 0) return null;
  return (
    <View className="gap-1 pt-4">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-sans-bold text-[15px] text-foreground">Buscas recentes</Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={clearRecent}>
          <Text className="font-sans-semibold text-[13px] text-muted-foreground">Limpar</Text>
        </Pressable>
      </View>
      {recent.map((term, index) => (
        <View
          className={`flex-row items-center gap-3 py-3 ${index < recent.length - 1 ? 'border-b border-border-soft' : ''}`}
          key={term}>
          <AppIcon color={colors.mutedForeground3} name="clock" size={18} />
          <Pressable
            accessibilityLabel={`Buscar ${term}`}
            accessibilityRole="button"
            className="flex-1 py-0.5"
            onPress={() => {
              setText(term);
              setQuery(term);
            }}>
            <Text className="font-sans text-[15px] text-foreground">{term}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={`Remover ${term} das buscas recentes`}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => forgetSearch(term)}>
            <AppIcon color={colors.mutedForeground3} name="close" size={18} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}
