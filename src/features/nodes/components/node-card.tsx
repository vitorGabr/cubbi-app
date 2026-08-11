import { Pressable, Text, View } from 'react-native';

import { nodeContentsLabel, nodeIconFor } from '@/features/nodes/components/node-icon';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors } from '@/shared/design/theme';
import { formatRelativeDate } from '@/shared/lib/date';

type NodeCardProps = {
  node: NodeListItem;
  /** Trecho da busca a ser realçado no título. */
  highlight?: string;
  /** Sobrescreve a miniatura do node; por padrão usa `node.thumbnailUrl`. */
  imageUrl?: string | null;
  onPress: () => void;
  /** Toque longo abre o menu de ações; sem ele o card só responde ao toque. */
  onLongPress?: () => void;
};

export function NodeCard({ node, highlight, imageUrl, onPress, onLongPress }: NodeCardProps) {
  const thumbnailUrl = imageUrl ?? node.thumbnailUrl;

  return (
    <Pressable
      accessibilityHint={onLongPress ? 'Segure para ver mais opções' : undefined}
      accessibilityLabel={`Abrir ${node.title}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-card border border-line-soft bg-white p-3 active:opacity-75"
      delayLongPress={300}
      onLongPress={onLongPress}
      onPress={onPress}>
      <View className="h-15 w-15 items-center justify-center overflow-hidden rounded-icon bg-brand-soft">
        {thumbnailUrl ? (
          <AppImage
            accessibilityLabel={`Foto de ${node.title}`}
            cachePolicy="memory-disk"
            className="h-full w-full"
            contentFit="cover"
            recyclingKey={node.id}
            source={thumbnailUrl}
            transition={180}
          />
        ) : (
          <AppIcon
            color={colors.brandStrong}
            name={nodeIconFor(node.title, node.metadata, node.childrenCount)}
            size={26}
          />
        )}
      </View>

      <View className="min-w-0 flex-1 gap-[3px]">
        <Text className="font-jakarta-bold text-base text-ink" numberOfLines={1}>
          <HighlightedTitle highlight={highlight} title={node.title} />
        </Text>
        <Text className="font-jakarta text-[13px] text-muted" numberOfLines={1}>
          {node.description || nodeContentsLabel(node.childrenCount)}
        </Text>
        <Text className="font-jakarta text-xs text-subtle">
          {formatRelativeDate(node.updatedAt)}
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
