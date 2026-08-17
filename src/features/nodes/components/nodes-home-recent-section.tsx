import { Pressable, ScrollView, Text, View } from 'react-native';

import { NodesHomeSection } from '@/features/nodes/components/nodes-home-section';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors } from '@/shared/design/theme';
import { formatRelativeDate } from '@/shared/lib/date';

export type RecentNode = {
  node: NodeListItem;
  /** Vazio quando o pai não está no cache: `/nodes/recent` varre a árvore toda e só devolve `parentId`. */
  location: string;
};

type NodesHomeRecentSectionProps = {
  items: RecentNode[];
  onOpenItem: (nodeId: string) => void;
  onViewAll: () => void;
};

export function NodesHomeRecentSection({
  items,
  onOpenItem,
  onViewAll,
}: NodesHomeRecentSectionProps) {
  return (
    <NodesHomeSection actionLabel="Ver tudo" title="Guardado recentemente" onAction={onViewAll}>
      {items.length > 0 ? (
        <ScrollView
          horizontal
          className="-mx-6"
          contentContainerClassName="gap-3 px-6"
          showsHorizontalScrollIndicator={false}>
          {items.map(({ node, location }) => (
            <RecentItemCard
              key={node.id}
              location={location}
              node={node}
              onPress={() => onOpenItem(node.id)}
            />
          ))}
        </ScrollView>
      ) : (
        <Text className="font-sans text-sm text-muted-foreground-2">
          Seus itens mais recentes aparecerão aqui.
        </Text>
      )}
    </NodesHomeSection>
  );
}

type RecentItemCardProps = {
  node: NodeListItem;
  location: string;
  onPress: () => void;
};

function RecentItemCard({ node, location, onPress }: RecentItemCardProps) {
  return (
    <Pressable
      accessibilityLabel={`Abrir ${node.title}`}
      accessibilityRole="button"
      className="h-40 w-36 overflow-hidden rounded-xl bg-foreground-muted active:opacity-80"
      onPress={onPress}>
      {node.thumbnailUrl ? (
        <AppImage
          accessibilityLabel={`Foto de ${node.title}`}
          cachePolicy="memory-disk"
          className="absolute inset-0"
          contentFit="cover"
          recyclingKey={node.id}
          source={node.thumbnailUrl}
          transition={180}
        />
      ) : (
        <View className="absolute inset-0 items-center justify-center bg-accent">
          <AppIcon color={colors.accentForeground} name="item" size={34} strokeWidth={1.7} />
        </View>
      )}
      <View className="absolute inset-x-0 bottom-0 gap-0.5 bg-foreground/85 px-3 pb-3 pt-6">
        <Text className="font-sans-bold text-[15px] text-white" numberOfLines={2}>
          {node.title}
        </Text>
        <Text className="font-sans text-[11px] text-white/65" numberOfLines={1}>
          {location ? `${location} · ` : ''}
          {formatRelativeDate(node.createdAt)}
        </Text>
      </View>
    </Pressable>
  );
}
