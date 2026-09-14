import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { ItemIconGrid } from '@/features/nodes/components/item-icon-grid';
import { useRecentItemIcons } from '@/features/nodes/hooks/use-recent-item-icons';
import {
  ITEM_ICON_CATEGORIES,
  type ItemIconCategory,
  type ItemIconName,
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

  const searching = query.trim().length > 0;
  const sections = useMemo(
    () => buildSections(query, category, searching ? [] : recentIcons),
    [query, category, searching, recentIcons],
  );

  return (
    <Sheet
      footer={
        <Button
          label="Usar este ícone"
          onPress={() => {
            onConfirm(pending);
          }}
        />
      }
      ref={ref}
      scrollable
      snapPoints={SNAP_POINTS}
      title="Escolher ícone"
      onDismiss={() => {
        onDismiss();
        setQuery('');
        setCategory('all');
        setPending(value);
        onClose();
      }}>
      <View className="gap-3.5 pb-2">
        <SearchBar
          placeholder="Buscar ícone"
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
            label="Todos"
            selected={category === 'all'}
            size="sm"
            onPress={() => setCategory('all')}
          />
          {ITEM_ICON_CATEGORIES.map((entry) => (
            <Chip
              key={entry.key}
              label={entry.label}
              selected={category === entry.key}
              size="sm"
              onPress={() => setCategory(entry.key)}
            />
          ))}
        </ScrollView>

        {sections.length === 0 ? (
          <Text className="py-6 text-center font-sans text-[14px] text-muted-foreground">
            Nenhum ícone com “{query.trim()}”.
          </Text>
        ) : (
          sections.map((section) => (
            <View className="gap-2.5" key={section.key}>
              <Text className="font-sans-semibold text-[13px] text-muted-foreground">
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
): IconSection[] {
  const sections: IconSection[] = [];
  if (recentIcons.length > 0 && category === 'all') {
    sections.push({ key: 'recent', label: 'Recentes', icons: recentIcons });
  }
  if (query.trim()) {
    const icons = searchItemIcons(query, category);
    return icons.length > 0 ? [{ key: 'results', label: 'Resultados', icons }] : [];
  }
  for (const entry of ITEM_ICON_CATEGORIES) {
    if (category !== 'all' && category !== entry.key) continue;
    const icons = searchItemIcons('', entry.key);
    if (icons.length > 0) {
      sections.push({ key: entry.key, label: entry.label, icons });
    }
  }
  return sections;
}
