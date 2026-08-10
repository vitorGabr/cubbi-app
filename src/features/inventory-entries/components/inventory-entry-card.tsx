import { Pressable, Text, View } from 'react-native';

import {
  inventoryEntryKindIcons,
  inventoryEntryKindLabels,
} from '@/features/inventory-entries/components/inventory-entry-kind';
import type { InventoryEntryListItem } from '@/features/inventory-entries/types/inventory-entry.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors } from '@/shared/design/theme';
import { formatRelativeDate } from '@/shared/lib/date';

type InventoryEntryCardProps = {
  entry: InventoryEntryListItem;
  /** Trecho da busca a ser realçado no título. */
  highlight?: string;
  /** Sobrescreve a miniatura da entry; por padrão usa `entry.thumbnailUrl`. */
  imageUrl?: string | null;
  onPress: () => void;
};

export function InventoryEntryCard({
  entry,
  highlight,
  imageUrl,
  onPress,
}: InventoryEntryCardProps) {
  const thumbnailUrl = imageUrl ?? entry.thumbnailUrl;

  return (
    <Pressable
      accessibilityLabel={`Abrir ${entry.title}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-card border border-line-soft bg-white p-3 active:opacity-75"
      onPress={onPress}>
      <View className="h-15 w-15 items-center justify-center overflow-hidden rounded-icon bg-brand-soft">
        {thumbnailUrl ? (
          <AppImage
            accessibilityLabel={`Foto de ${entry.title}`}
            cachePolicy="memory-disk"
            className="h-full w-full"
            contentFit="cover"
            recyclingKey={entry.id}
            source={thumbnailUrl}
            transition={180}
          />
        ) : (
          <AppIcon
            color={colors.brandStrong}
            name={inventoryEntryKindIcons[entry.kind]}
            size={26}
          />
        )}
      </View>

      <View className="min-w-0 flex-1 gap-[3px]">
        <Text className="font-jakarta-bold text-base text-ink" numberOfLines={1}>
          <HighlightedTitle highlight={highlight} title={entry.title} />
        </Text>
        <Text className="font-jakarta text-[13px] text-muted" numberOfLines={1}>
          {entry.description || inventoryEntryKindLabels[entry.kind]}
        </Text>
        <Text className="font-jakarta text-xs text-subtle">
          {formatRelativeDate(entry.updatedAt)}
        </Text>
      </View>

      <AppIcon color={colors.lineStrong} name="chevron-right" size={16} />
    </Pressable>
  );
}

function HighlightedTitle({ title, highlight }: { title: string; highlight?: string }) {
  const query = highlight?.trim();

  if (!query) {
    return <>{title}</>;
  }

  const index = title.toLocaleLowerCase('pt-BR').indexOf(query.toLocaleLowerCase('pt-BR'));

  if (index < 0) {
    return <>{title}</>;
  }

  return (
    <>
      {title.slice(0, index)}
      <Text className="bg-brand-soft">{title.slice(index, index + query.length)}</Text>
      {title.slice(index + query.length)}
    </>
  );
}
