import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { nodeIconFor } from '@/features/nodes/components/node-icon';
import type { NodeImage } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors, shadows } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type NodeDetailHeroProps = {
  title: string;
  image?: NodeImage;
  compact: boolean;
  showActions: boolean;
  onBack: () => void;
  onEdit: () => void;
  onMore: () => void;
};

export function NodeDetailHero({
  title,
  image,
  compact,
  showActions,
  onBack,
  onEdit,
  onMore,
}: NodeDetailHeroProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className={cn(
        'w-full items-center justify-center bg-accent',
        compact ? 'h-70.5' : 'h-92.5',
      )}>
      {image ? (
        <AppImage
          accessibilityLabel={`Foto de ${title}`}
          cachePolicy="memory-disk"
          className="h-full w-full"
          contentFit="cover"
          recyclingKey={image.id}
          source={image.url}
          transition={200}
        />
      ) : (
        <View className="items-center gap-3">
          <View className="h-16 w-16 -rotate-6 items-center justify-center rounded-xl bg-white/90">
            <AppIcon
              color={colors.accentForeground}
              name={nodeIconFor(compact ? 1 : 0)}
              size={32}
            />
          </View>
          <Text className="font-sans text-[13px] text-muted-foreground-2">
            Nenhuma foto registrada
          </Text>
        </View>
      )}

      <Pressable
        accessibilityLabel="Voltar"
        accessibilityRole="button"
        className="absolute left-6 h-10 w-10 items-center justify-center rounded-full bg-white active:opacity-70"
        style={{ top: insets.top + 12, boxShadow: shadows.float }}
        onPress={onBack}>
        <AppIcon color={colors.foreground} name="back" size={20} strokeWidth={2.4} />
      </Pressable>

      {showActions && (
        <View className="absolute right-6 flex-row gap-2.5" style={{ top: insets.top + 12 }}>
          <Pressable
            accessibilityLabel="Editar item"
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-full bg-white active:opacity-70"
            style={{ boxShadow: shadows.float }}
            onPress={onEdit}>
            <AppIcon color={colors.foreground} name="edit" size={19} strokeWidth={2.3} />
          </Pressable>
          <Pressable
            accessibilityLabel="Mais opções"
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-full bg-white active:opacity-70"
            style={{ boxShadow: shadows.float }}
            onPress={onMore}>
            <AppIcon color={colors.foreground} name="more" size={21} strokeWidth={2.5} />
          </Pressable>
        </View>
      )}
    </View>
  );
}
