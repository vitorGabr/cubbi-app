import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useRecentNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import {
  ITEM_ICON_CATEGORIES,
  type ItemIconCategory,
  type ItemIconName,
  itemIconEntry,
  itemIconOf,
  searchItemIcons,
} from '@/features/nodes/services/item-icon';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { Chip } from '@/shared/components/ui/chip';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { SearchBar } from '@/shared/components/ui/search-bar';
import { Sheet, useSheet } from '@/shared/components/ui/sheet';
import { cn } from '@/shared/lib/cn';

type ItemIconSheetProps = {
  visible: boolean;
  value: ItemIconName;
  onConfirm: (icon: ItemIconName) => void;
  onClose: () => void;
};

const SNAP_POINTS = ['88%'];
const RECENT_LIMIT = 30;
const RECENT_ICONS_MAX = 4;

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

function useRecentItemIcons(): ItemIconName[] {
  const recentQuery = useRecentNodesQuery(RECENT_LIMIT);
  return useMemo(() => {
    const icons: ItemIconName[] = [];
    for (const node of recentQuery.data ?? []) {
      if (isEnvironment(node)) continue;
      const icon = itemIconOf(node);
      if (!icons.includes(icon)) icons.push(icon);
      if (icons.length >= RECENT_ICONS_MAX) break;
    }
    return icons;
  }, [recentQuery.data]);
}

const GRID_COLUMNS = 4;
const GRID_GAP = 10;

type ItemIconGridProps = {
  icons: readonly ItemIconName[];
  value: ItemIconName;
  onChange: (icon: ItemIconName) => void;
  /** Célula extra renderizada no fim da grade (ex.: botão "Mais"); recebe o tamanho da célula. */
  trailing?: (size: number) => ReactNode;
};

export function ItemIconGrid({ icons, value, onChange, trailing }: ItemIconGridProps) {
  const [width, setWidth] = useState(0);
  const size = width > 0 ? Math.floor((width - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS) : 0;

  return (
    <View
      className="flex-row flex-wrap"
      style={{ gap: GRID_GAP }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {size > 0
        ? icons.map((icon) => {
            const selected = icon === value;
            return (
              <Pressable
                accessibilityLabel={itemIconEntry(icon).label}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                className={cn(
                  'items-center justify-center rounded-xl border-2 active:opacity-80',
                  selected ? 'border-primary bg-accent' : 'border-transparent bg-secondary',
                )}
                key={icon}
                style={{ width: size, height: size }}
                onPress={() => onChange(icon)}>
                <Icon3D name={icon} size={Math.round(size * 0.62)} />
                {selected ? (
                  <View className="absolute -right-1.5 -top-1.5 h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-primary">
                    <AppIcon
                      colorClassName="accent-primary-foreground"
                      name="check"
                      size={10}
                      strokeWidth={3}
                    />
                  </View>
                ) : null}
              </Pressable>
            );
          })
        : null}
      {size > 0 ? trailing?.(size) : null}
    </View>
  );
}
