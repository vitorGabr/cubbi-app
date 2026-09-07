import { Pressable, Text, View } from 'react-native';

import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { colors } from '@/shared/design/theme';
import { formatShortRelativeDate } from '@/shared/lib/date';

type ItemRowProps = {
  node: NodeListItem;
  /** Linha secundária: nome do ambiente na Home, observação no detalhe do ambiente. */
  subtitle?: string;
  /** Mostra a data relativa curta à direita ("Hoje", "Ontem", "2 dias"). */
  showDate?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

const THUMBNAIL_SIZE = 40;

/** Linha de item nas listas: foto (ou caixa 3D), nome, ambiente e data. */
export function ItemRow({ node, subtitle, showDate = true, onPress, onLongPress }: ItemRowProps) {
  return (
    <Pressable
      accessibilityHint={onLongPress ? 'Segure para ver mais opções' : undefined}
      accessibilityLabel={`Abrir ${node.title}`}
      accessibilityRole="button"
      className="min-h-[58px] flex-row items-center gap-3 px-4 py-2 active:bg-secondary"
      delayLongPress={300}
      onLongPress={onLongPress}
      onPress={onPress}>
      {node.thumbnailUrl ? (
        <AppImage
          accessibilityLabel={`Foto de ${node.title}`}
          cachePolicy="disk"
          className="rounded-md bg-secondary"
          contentFit="cover"
          recyclingKey={node.id}
          source={{ uri: node.thumbnailUrl, cacheKey: `thumb-${node.id}` }}
          style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
          transition={150}
        />
      ) : (
        <Icon3D name={itemIconOf(node)} size={THUMBNAIL_SIZE} />
      )}
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[15px] leading-5 text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        {subtitle ? (
          <Text
            className="font-sans text-[13px] leading-[18px] text-muted-foreground"
            numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {showDate ? (
        <Text className="font-sans text-[13px] text-muted-foreground">
          {formatShortRelativeDate(node.updatedAt)}
        </Text>
      ) : null}
      <AppIcon color={colors.mutedForeground3} name="chevron-right" size={16} />
    </Pressable>
  );
}
