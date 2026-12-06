import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { nodeSearchQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { buildNodeIndex } from '@/features/nodes/services/node-location';
import { pushRecentSearch, removeRecentSearch } from '@/features/nodes/services/recent-searches';
import { searchTextFromParam } from '@/features/nodes/services/search-query';
import {
  loadRecentSearches,
  saveRecentSearches,
} from '@/features/nodes/services/recent-searches-storage';
import type { NodeListItem } from '@/features/nodes/types/node.types';

const SEARCH_DEBOUNCE_MS = 300;

export function useSearch() {
  const params = useLocalSearchParams<{ 'root-id'?: string; q?: string }>();
  const [text, setText] = useState(() => searchTextFromParam(params.q));
  const [query, setQuery] = useState(() => searchTextFromParam(params.q).trim());

  const [scopeId, setScopeId] = useState(params['root-id'] ?? '');
  const [recent, setRecent] = useState(loadRecentSearches);

  const queryClient = useQueryClient();
  const rootsQuery = useRootNodesQuery();
  const searchQuery = useQuery(nodeSearchQueryOptions(query, queryClient, scopeId || undefined));
  const { nodeMenu, nodeActionsSheet } = useNodeActions();

  useEffect(() => {
    const handle = setTimeout(() => setQuery(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [text]);

  const environments = rootsQuery.data ?? [];
  const results = searchQuery.data?.data ?? [];
  const total = searchQuery.data?.meta.total ?? 0;
  const searchedOnDevice = searchQuery.data?.source === 'device';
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

  function openResult(_node: NodeListItem): void {
    rememberSearch(query);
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
    nodeMenu,
    openResult,
    query,
    recent,
    rememberSearch,
    results,
    searchedOnDevice,
    scopeId,
    searchQuery,
    setQuery,
    setScopeId,
    setText,
    text,
    total,
  };
}

export type SearchState = ReturnType<typeof useSearch>;
