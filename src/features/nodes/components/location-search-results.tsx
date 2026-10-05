import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { LocationRow } from '@/features/nodes/components/location-row';
import { nodeSearchQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { itemCountLabel } from '@/features/nodes/services/environment';
import { isWithin, trailLabel } from '@/features/nodes/services/location-trail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { LoadingState } from '@/shared/components/feedback/loading-state';

const SEARCH_DEBOUNCE_MS = 300;

type LocationSearchResultsProps = {
  text: string;
  excludeId?: string;
  onOpen: (node: NodeListItem) => void;
};

export function LocationSearchResults({ text, excludeId, onOpen }: LocationSearchResultsProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const queryClient = useQueryClient();
  const typed = text.trim();
  const [query, setQuery] = useState(typed);
  const searchQuery = useQuery(nodeSearchQueryOptions(query, queryClient));
  const visible = (searchQuery.data?.data ?? []).filter((node) => !isWithin(node, excludeId));

  useEffect(() => {
    const handle = setTimeout(() => setQuery(typed), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [typed]);

  if (typed !== query || searchQuery.isPending) {
    return <LoadingState label={t('nodes:search.searching')} />;
  }

  if (visible.length === 0) {
    return (
      <Text className="px-3 py-4 text-center font-sans text-sm text-muted-foreground">
        {t('nodes:location.noMatch', { query: typed })}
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
