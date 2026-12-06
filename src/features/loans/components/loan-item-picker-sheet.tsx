import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { nodeSearchQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { useRecentNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { trailLabel } from '@/features/nodes/services/location-trail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { Sheet } from '@/shared/components/ui/sheet';
import { Spinner } from '@/shared/components/ui/spinner';
import { useSheet } from '@/shared/hooks/use-sheet';

type LoanItemPickerSheetProps = {
  visible: boolean;
  title?: string;
  onSelect: (node: NodeListItem) => void;
  onClose: () => void;
};

const SNAP_POINTS = ['85%'];
const SEARCH_DEBOUNCE_MS = 300;
const RECENT_LIMIT = 20;

export function LoanItemPickerSheet({
  visible,
  title,
  onSelect,
  onClose,
}: LoanItemPickerSheetProps) {
  const { t } = useTranslation(['loans', 'common']);
  const { ref, present, dismiss, onDismiss } = useSheet();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const queryClient = useQueryClient();
  const searchQuery = useQuery(nodeSearchQueryOptions(query, queryClient));
  const recentQuery = useRecentNodesQuery(RECENT_LIMIT);

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  useEffect(() => {
    const handle = setTimeout(() => setQuery(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [text]);

  const searching = query.length > 0;
  const loading = searching ? searchQuery.isPending : recentQuery.isPending;
  const source = searching ? (searchQuery.data?.data ?? []) : (recentQuery.data ?? []);
  const items = source.filter((node) => node.parentId !== null);

  return (
    <Sheet
      actionLabel={t('common:cancel')}
      ref={ref}
      scrollable
      snapPoints={SNAP_POINTS}
      title={title ?? t('loans:picker.title')}
      onDismiss={() => {
        onDismiss();
        setText('');
        setQuery('');
        onClose();
      }}>
      <View className="gap-3 pb-2">
        <SearchBar
          placeholder={t('loans:picker.search')}
          size="md"
          value={text}
          onChangeText={setText}
          onClear={() => setText('')}
        />
        {searching ? null : <SectionTitle title={t('loans:picker.recent')} variant="overline" />}
        {loading ? (
          <View className="items-center py-8">
            <Spinner />
          </View>
        ) : items.length === 0 ? (
          <Text className="py-6 text-center font-sans text-sm text-muted-foreground">
            {t('loans:picker.none')}
          </Text>
        ) : (
          items.map((node) => (
            <PickerRow key={node.id} node={node} onPress={() => onSelect(node)} />
          ))
        )}
      </View>
    </Sheet>
  );
}

type PickerRowProps = {
  node: NodeListItem;
  onPress: () => void;
};

function PickerRow({ node, onPress }: PickerRowProps) {
  return (
    <Pressable
      accessibilityLabel={node.title}
      accessibilityRole="button"
      className="min-h-14 flex-row items-center gap-3 rounded-lg px-1 py-1.5 active:bg-secondary"
      onPress={onPress}>
      <Icon3D name={itemIconOf(node)} size={40} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {trailLabel(node.ancestors)}
        </Text>
      </View>
      <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
    </Pressable>
  );
}
