import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import {
  CreateEnvironmentCard,
  EnvironmentChoiceCard,
} from '@/features/nodes/components/environment-choice-card';
import { EnvironmentQuickCreate } from '@/features/nodes/components/environment-quick-create';
import { LocationBreadcrumbs } from '@/features/nodes/components/location-breadcrumbs';
import { LocationRow } from '@/features/nodes/components/location-row';
import { LocationSearchResults } from '@/features/nodes/components/location-search-results';
import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { useNodeChildrenQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { useNodePathQuery } from '@/features/nodes/hooks/use-node-path-query';
import { trailLabel, trailOf } from '@/features/nodes/services/location-trail';
import type { Node, NodeListItem, NodePathItem } from '@/features/nodes/types/node.types';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

type LocationBrowserProps = {
  selectedId: string;
  onChange: (trail: NodePathItem[]) => void;
};

export function LocationBrowser({ selectedId, onChange }: LocationBrowserProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const queryClient = useQueryClient();
  const [initialId] = useState(selectedId);
  const initialPath = useNodePathQuery(initialId);
  const [chosenTrail, setChosenTrail] = useState<NodePathItem[] | null>(null);
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);

  const initialUnavailable = initialPath.isError || isWaitingForNetwork(initialPath);
  const trail = chosenTrail ?? (initialId && !initialUnavailable ? (initialPath.data ?? null) : []);
  const current = trail?.at(-1);
  const rootsQuery = useRootNodesQuery();
  const childrenQuery = useNodeChildrenQuery(current?.id);

  function navigate(next: NodePathItem[]): void {
    setChosenTrail(next);
    setCreating(false);
    onChange(next);
  }

  function open(node: Node | NodeListItem, nextTrail: NodePathItem[]): void {
    queryClient.setQueryData<Node>(nodeKeys.detail(node.id), (cached) => cached ?? node);
    setText('');
    navigate(nextTrail);
  }

  function openFromLevel(node: NodeListItem): void {
    open(node, [...(trail ?? []), { id: node.id, title: node.title }]);
  }

  if (trail === null) {
    return <LoadingState label={t('nodes:location.loading')} />;
  }

  const levelQuery = current ? childrenQuery : rootsQuery;
  const visibleNodes = levelQuery.data ?? [];

  return (
    <View className="gap-3.5">
      <SearchBar
        placeholder={t('nodes:location.searchPlaceholder')}
        size="md"
        value={text}
        onChangeText={setText}
        onClear={() => setText('')}
      />

      {text.trim() ? (
        <LocationSearchResults text={text} onOpen={(node) => open(node, trailOf(node))} />
      ) : (
        <>
          <LocationBreadcrumbs trail={trail} onNavigate={navigate} />

          <LevelHeading trail={trail} />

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
          ) : (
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
          )}

          {creating ? (
            <EnvironmentQuickCreate
              parent={current}
              onCancel={() => setCreating(false)}
              onCreated={(node) => open(node, [...trail, { id: node.id, title: node.title }])}
            />
          ) : current ? (
            <CreateEnvironmentRow
              hint={t('nodes:location.createInsideHint')}
              label={t('nodes:location.createInside', { title: current.title })}
              onPress={() => setCreating(true)}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

type LevelHeadingProps = {
  trail: readonly NodePathItem[];
};

function LevelHeading({ trail }: LevelHeadingProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const current = trail.at(-1);

  if (!current) {
    return (
      <Text className="px-1 font-sans text-footnote text-muted-foreground">
        {t('nodes:location.chooseEnvironmentHint')}
      </Text>
    );
  }

  return (
    <>
      <SelectedPlace title={current.title} trail={trail} />
      <SectionTitle
        title={t('nodes:location.inside', { title: current.title })}
        variant="overline"
      />
    </>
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
      <GlyphTile name="localizacao" size={40} />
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
