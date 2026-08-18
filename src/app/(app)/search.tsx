import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeCard } from '@/features/nodes/components/node-card';
import {
  NodeSearchInput,
  type NodeSearchState,
} from '@/features/nodes/components/node-search-input';
import { nodeSearchQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type SearchScope = 'folder' | 'app';

export default function NodeSearchScreen() {
  const params = useLocalSearchParams<{ 'root-id'?: string }>();
  const rootId = params['root-id'] || undefined;

  const [search, setSearch] = useState<NodeSearchState>({ status: 'settled', query: '' });
  const [scope, setScope] = useState<SearchScope>('folder');

  const queryValue = search.status === 'settled' ? search.query : '';
  const scopedRootId = rootId && scope === 'folder' ? rootId : undefined;
  const searchQuery = useQuery(nodeSearchQueryOptions(queryValue, scopedRootId));

  const rootQuery = useNodeQuery(rootId ?? '');
  const root = rootQuery.data;

  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const isSearching =
    search.status === 'typing' || (queryValue.length > 0 && searchQuery.isPending);
  const results = isSearching ? [] : (searchQuery.data?.data ?? []);
  const total = searchQuery.data?.meta.total ?? 0;
  const isScoped = root !== undefined && scope === 'folder';
  const hasResultsLine = queryValue.length > 0 && !isSearching && !searchQuery.isError;

  return (
    <Screen contentClassName="px-0" edges={['top', 'bottom', 'left', 'right']}>
      <FlatList
        contentContainerClassName="grow gap-3 px-6 pb-8"
        data={results}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={(node) => node.id}
        renderItem={({ item }) => (
          <NodeCard
            node={item}
            highlight={queryValue}
            onLongPress={() => openNodeActions(item)}
            onPress={() => router.push(`/nodes/${item.id}`)}
          />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-1.5 pt-5">
            {root ? (
              <View className="flex-row items-center gap-3">
                <Pressable
                  accessibilityLabel="Voltar"
                  accessibilityRole="button"
                  className="h-10 w-10 items-center justify-center rounded-full bg-background active:opacity-70"
                  onPress={() => router.back()}>
                  <AppIcon color={colors.foreground} name="back" size={20} />
                </Pressable>
                <AppIcon color={colors.primary} name="folder" size={20} strokeWidth={2.4} />
                <Text
                  className="min-w-0 flex-1 font-sans-bold text-[19px] text-foreground"
                  numberOfLines={1}>
                  {root.title}
                </Text>
              </View>
            ) : null}

            <NodeSearchInput
              accessibilityLabel={root ? `Buscar em ${root.title}` : 'Buscar itens e locais'}
              placeholder={root ? 'Buscar nesta pasta…' : 'Buscar item ou local…'}
              onCancel={root ? undefined : () => router.back()}
              onSearchChange={setSearch}
            />

            {root ? (
              <View className="flex-row gap-2.5">
                <ScopeChip
                  active={scope === 'folder'}
                  label="Nesta pasta"
                  onPress={() => setScope('folder')}
                />
                <ScopeChip
                  active={scope === 'app'}
                  label="Em todo o app"
                  onPress={() => setScope('app')}
                />
              </View>
            ) : null}

            {hasResultsLine ? (
              isScoped ? (
                // Sem "N de M": a busca com `rootId` varre a subárvore inteira, e
                // `childrenCount` só conta filhos diretos — o total daria menor que o
                // número de resultados numa pasta com itens aninhados.
                <Text className="border-t border-border-soft pt-4 font-sans-bold text-[13px] uppercase tracking-wide text-muted-foreground-3">
                  {total} {total === 1 ? 'item encontrado' : 'itens encontrados'}
                </Text>
              ) : (
                <Text className="font-sans text-[13px] text-muted-foreground-2">
                  <Text className="font-sans-bold text-foreground">{total}</Text>{' '}
                  {total === 1 ? 'resultado' : 'resultados'} para “{queryValue}”
                  {total > results.length ? ` · exibindo ${results.length}` : ''}
                </Text>
              )
            ) : null}
          </View>
        }
        ListFooterComponent={
          // Saída para quem não achou na pasta: repete a mesma busca sem escopo.
          isScoped && hasResultsLine ? (
            <Pressable
              accessibilityLabel={`Buscar ${queryValue} em todo o app`}
              accessibilityRole="button"
              className="flex-row items-center gap-2.5 rounded-xl border border-dashed border-border-strong px-4 py-4 active:bg-background"
              onPress={() => setScope('app')}>
              <AppIcon color={colors.mutedForeground2} name="search" size={18} />
              <Text className="min-w-0 flex-1 font-sans text-[15px] text-foreground">
                Buscar “{queryValue}” em todo o app
              </Text>
              <AppIcon color={colors.mutedForeground3} name="chevron-right" size={18} />
            </Pressable>
          ) : null
        }
        ListEmptyComponent={
          isSearching ? (
            <LoadingState
              label={isScoped ? 'Procurando nesta pasta...' : 'Procurando em todos os locais...'}
            />
          ) : queryValue.length === 0 ? (
            <EmptyState
              description="Digite o nome ou a descrição do item que você quer encontrar."
              icon="search"
              title={isScoped ? `Buscar em ${root.title}` : 'Buscar em tudo'}
            />
          ) : searchQuery.isError ? (
            <ErrorState error={searchQuery.error} onRetry={() => void searchQuery.refetch()} />
          ) : (
            <EmptyState
              description="Tente buscar outro nome ou uma parte da descrição."
              icon="search"
              title="Nada encontrado"
            />
          )
        }
      />

      {nodeActionsSheet}
    </Screen>
  );
}

type ScopeChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function ScopeChip({ label, active, onPress }: ScopeChipProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={cn(
        'rounded-full px-5 py-3 active:opacity-80',
        active ? 'bg-primary' : 'bg-background',
      )}
      onPress={onPress}>
      <Text
        className={cn(
          'font-sans-bold text-[15px]',
          active ? 'text-primary-foreground' : 'text-muted-foreground-2',
        )}>
        {label}
      </Text>
    </Pressable>
  );
}
