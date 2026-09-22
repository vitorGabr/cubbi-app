import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import {
  CreateEnvironmentCard,
  EnvironmentChoiceCard,
} from '@/features/nodes/components/environment-choice-card';
import { EnvironmentQuickCreate } from '@/features/nodes/components/environment-quick-create';
import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import { LocationBreadcrumbs } from '@/features/nodes/components/location-breadcrumbs';
import { LocationRow } from '@/features/nodes/components/location-row';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { nodeSearchQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { useNodeChildrenQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { useNodePathQuery } from '@/features/nodes/hooks/use-node-path-query';
import { itemCountLabel } from '@/features/nodes/services/environment';
import { isWithin, trailLabel, trailOf } from '@/features/nodes/services/location-trail';
import type { Node, NodeListItem, NodePathItem } from '@/features/nodes/types/node.types';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

type LocationBrowserProps = {
  selectedId: string;
  onChange: (trail: NodePathItem[]) => void;
  excludeId?: string;
  layout: 'grid' | 'list';
};

const SEARCH_DEBOUNCE_MS = 300;

export function LocationBrowser({ selectedId, onChange, excludeId, layout }: LocationBrowserProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const queryClient = useQueryClient();
  const [initialId] = useState(selectedId);
  const initialPath = useNodePathQuery(initialId);
  const [chosenTrail, setChosenTrail] = useState<NodePathItem[] | null>(null);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const initialUnavailable = initialPath.isError || isWaitingForNetwork(initialPath);
  const trail = chosenTrail ?? (initialId && !initialUnavailable ? (initialPath.data ?? null) : []);
  const current = trail?.at(-1);
  const rootsQuery = useRootNodesQuery();
  const childrenQuery = useNodeChildrenQuery(current?.id);
  const searchQuery = useQuery(nodeSearchQueryOptions(query, queryClient));

  useEffect(() => {
    const handle = setTimeout(() => setQuery(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [text]);

  function navigate(next: NodePathItem[]): void {
    setChosenTrail(next);
    setCreating(false);
    onChange(next);
  }

  function open(node: Node | NodeListItem, nextTrail: NodePathItem[]): void {
    queryClient.setQueryData<Node>(nodeKeys.detail(node.id), (cached) => cached ?? node);
    setText('');
    setQuery('');
    navigate(nextTrail);
  }

  function openFromLevel(node: NodeListItem): void {
    open(node, [...(trail ?? []), { id: node.id, title: node.title }]);
  }

  if (trail === null) {
    return <LoadingState label={t('nodes:location.loading')} />;
  }

  const searching = text.trim().length > 0;
  const levelQuery = current ? childrenQuery : rootsQuery;
  const visibleNodes = (levelQuery.data ?? []).filter((node) => !isWithin(node, excludeId));

  return (
    <View className="gap-3.5">
      <SearchBar
        placeholder={t('nodes:location.searchPlaceholder')}
        size="md"
        value={text}
        onChangeText={setText}
        onClear={() => setText('')}
      />

      {searching ? (
        <SearchLevel
          excludeId={excludeId}
          isLoading={text.trim() !== query || searchQuery.isPending}
          query={text.trim()}
          results={searchQuery.data?.data ?? []}
          onOpen={(node) => open(node, trailOf(node))}
        />
      ) : (
        <>
          <LocationBreadcrumbs trail={trail} onNavigate={navigate} />

          {current ? <SelectedPlace title={current.title} trail={trail} /> : null}

          {current ? (
            <SectionTitle
              title={t('nodes:location.inside', { title: current.title })}
              variant="overline"
            />
          ) : (
            <Text className="px-1 font-sans text-footnote text-muted-foreground">
              {t('nodes:location.chooseEnvironmentHint')}
            </Text>
          )}

          {isFirstLoad(levelQuery) ? (
            <LoadingState label={t('nodes:location.loading')} />
          ) : isWaitingForNetwork(levelQuery) ? (
            <Text className="px-1 py-1 font-sans text-footnote text-muted-foreground">
              {t('common:offline.notCachedDescription')}
            </Text>
          ) : current ? (
            <View className="gap-1">
              {visibleNodes.map((node) => (
                <LocationRow key={node.id} node={node} onPress={() => openFromLevel(node)} />
              ))}
              {visibleNodes.length === 0 ? (
                <Text className="px-1 py-1 font-sans text-footnote text-muted-foreground">
                  {t('nodes:location.emptyInside', { title: current.title })}
                </Text>
              ) : null}
            </View>
          ) : layout === 'grid' ? (
            <View className="flex-row flex-wrap gap-3">
              {visibleNodes.map((node) => (
                <EnvironmentChoiceCard
                  className="w-[47%] grow"
                  key={node.id}
                  node={node}
                  selected={false}
                  onPress={() => openFromLevel(node)}
                />
              ))}
              {creating ? null : (
                <CreateEnvironmentCard className="w-[47%] grow" onPress={() => setCreating(true)} />
              )}
            </View>
          ) : (
            <View className="gap-1">
              {visibleNodes.map((node) => (
                <EnvironmentRow key={node.id} node={node} onPress={() => openFromLevel(node)} />
              ))}
            </View>
          )}

          {creating ? (
            <EnvironmentQuickCreate
              parent={current}
              onCancel={() => setCreating(false)}
              onCreated={(node) => open(node, [...trail, { id: node.id, title: node.title }])}
            />
          ) : current ? (
            <CreatePlaceRow title={current.title} onPress={() => setCreating(true)} />
          ) : layout === 'list' ? (
            <CreateEnvironmentRow className="mt-1" onPress={() => setCreating(true)} />
          ) : null}
        </>
      )}
    </View>
  );
}

type SelectedPlaceProps = {
  title: string;
  trail: readonly NodePathItem[];
};

function SelectedPlace({ title, trail }: SelectedPlaceProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const above = trail.slice(0, -1);

  return (
    <Card
      accessibilityLabel={t('nodes:location.selectedLabel', { path: trailLabel(trail) })}
      className="flex-row items-center gap-3 px-4 py-3"
      variant="accent">
      <Icon3D name="localizacao" size={40} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-xs uppercase tracking-wide text-primary">
          {t('nodes:location.storeHere')}
        </Text>
        <Text
          className="mt-0.5 font-sans-extrabold text-body tracking-snug text-foreground"
          numberOfLines={1}>
          {title}
        </Text>
        {above.length > 0 ? (
          <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
            {trailLabel(above)}
          </Text>
        ) : null}
      </View>
      <View className="h-[22px] w-[22px] items-center justify-center rounded-full bg-primary">
        <AppIcon
          colorClassName="accent-primary-foreground"
          name="check"
          size={12}
          strokeWidth={3}
        />
      </View>
    </Card>
  );
}

type CreatePlaceRowProps = {
  title: string;
  onPress: () => void;
};

function CreatePlaceRow({ title, onPress }: CreatePlaceRowProps) {
  const { t } = useTranslation(['nodes', 'common']);

  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-lg border-[1.5px] border-dashed border-border-strong px-3 py-1.5 active:bg-secondary"
      onPress={onPress}>
      <Icon3D name="caixa-aberta" size={44} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-primary" numberOfLines={1}>
          {t('nodes:location.createInside', { title })}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {t('nodes:location.createInsideHint')}
        </Text>
      </View>
      <AppIcon colorClassName="accent-primary" name="add" size={20} strokeWidth={2.4} />
    </Pressable>
  );
}

type SearchLevelProps = {
  query: string;
  results: NodeListItem[];
  isLoading: boolean;
  excludeId?: string;
  onOpen: (node: NodeListItem) => void;
};

function SearchLevel({ query, results, isLoading, excludeId, onOpen }: SearchLevelProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const visible = results.filter((node) => !isWithin(node, excludeId));

  if (isLoading) {
    return <LoadingState label={t('nodes:search.searching')} />;
  }

  if (visible.length === 0) {
    return (
      <Text className="px-3 py-4 text-center font-sans text-sm text-muted-foreground">
        {t('nodes:location.noMatch', { query })}
      </Text>
    );
  }

  return (
    <View className="gap-1">
      {visible.map((node) => (
        <LocationRow
          key={node.id}
          node={node}
          subtitle={
            node.ancestors.length > 0
              ? trailLabel(node.ancestors)
              : itemCountLabel(node.childrenCount)
          }
          onPress={() => onOpen(node)}
        />
      ))}
    </View>
  );
}
