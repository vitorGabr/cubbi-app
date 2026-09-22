import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { ItemIconGrid } from '@/features/nodes/components/item-icon-grid';
import { useRecentItemIcons } from '@/features/nodes/hooks/use-recent-item-icons';
import {
  ITEM_ICON_CATEGORIES,
  type ItemIconCategory,
  type ItemIconName,
  itemIconCategoryLabel,
  searchItemIcons,
} from '@/features/nodes/services/item-icon';
import { Button } from '@/shared/components/ui/button';
import { Chip } from '@/shared/components/ui/chip';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';

type ItemIconSheetProps = {
  visible: boolean;
  value: ItemIconName;
  onConfirm: (icon: ItemIconName) => void;
  onClose: () => void;
};

const SNAP_POINTS = ['88%'];

export function ItemIconSheet({ visible, value, onConfirm, onClose }: ItemIconSheetProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const { ref, present, dismiss, onDismiss } = useSheet();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ItemIconCategory | 'all'>('all');
  const [pending, setPending] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);
  const recentIcons = useRecentItemIcons();

  // Realinha a seleção pendente sempre que o valor confirmado mudar fora do sheet.
  if (syncedValue !== value) {
    setSyncedValue(value);
    setPending(value);
  }

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  const sections = buildSections(query, category, recentIcons, t);

  return (
    <Sheet
      footer={
        <Button
          label={t('nodes:itemIconPicker.useIcon')}
          onPress={() => {
            onConfirm(pending);
          }}
        />
      }
      ref={ref}
      scrollable
      snapPoints={SNAP_POINTS}
      title={t('nodes:itemIconPicker.sheetTitle')}
      onDismiss={() => {
        onDismiss();
        setQuery('');
        setCategory('all');
        setPending(value);
        onClose();
      }}>
      <View className="gap-3.5 pb-2">
        <SearchBar
          placeholder={t('nodes:itemIconPicker.searchPlaceholder')}
          size="md"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
        />

        <ScrollView
          contentContainerClassName="flex-row gap-2"
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}>
          <Chip
            label={t('nodes:itemIconPicker.all')}
            selected={category === 'all'}
            size="sm"
            onPress={() => setCategory('all')}
          />
          {ITEM_ICON_CATEGORIES.map((entry) => (
            <Chip
              key={entry}
              label={itemIconCategoryLabel(entry)}
              selected={category === entry}
              size="sm"
              onPress={() => setCategory(entry)}
            />
          ))}
        </ScrollView>

        {sections.length === 0 ? (
          <Text className="py-6 text-center font-sans text-sm text-muted-foreground">
            {t('nodes:itemIconPicker.noMatch', { query: query.trim() })}
          </Text>
        ) : (
          sections.map((section) => (
            <View className="gap-2.5" key={section.key}>
              <Text className="font-sans-semibold text-footnote text-muted-foreground">
                {section.label}
              </Text>
              <ItemIconGrid icons={section.icons} value={pending} onChange={setPending} />
            </View>
          ))
        )}
      </View>
    </Sheet>
  );
}

type IconSection = { key: string; label: string; icons: ItemIconName[] };

function buildSections(
  query: string,
  category: ItemIconCategory | 'all',
  recentIcons: ItemIconName[],
  t: TFunction<['nodes', 'common']>,
): IconSection[] {
  const sections: IconSection[] = [];
  if (recentIcons.length > 0 && category === 'all') {
    sections.push({ key: 'recent', label: t('nodes:itemIconPicker.recent'), icons: recentIcons });
  }
  if (query.trim()) {
    const icons = searchItemIcons(query, category);
    return icons.length > 0
      ? [{ key: 'results', label: t('nodes:itemIconPicker.results'), icons }]
      : [];
  }
  for (const entry of ITEM_ICON_CATEGORIES) {
    if (category !== 'all' && category !== entry) continue;
    const icons = searchItemIcons('', entry);
    if (icons.length > 0) {
      sections.push({ key: entry, label: itemIconCategoryLabel(entry), icons });
    }
  }
  return sections;
}
