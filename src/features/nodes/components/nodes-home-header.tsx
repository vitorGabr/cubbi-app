import { Pressable, Text, View } from 'react-native';

import { AppImage } from '@/shared/components/ui/app-image';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type NodesHomeHeaderProps = {
  firstName: string;
  imageUrl: string | null;
  initial: string;
  onOpenProfile: () => void;
  onSearch?: () => void;
};

export function NodesHomeHeader({
  firstName,
  imageUrl,
  initial,
  onOpenProfile,
  onSearch,
}: NodesHomeHeaderProps) {
  return (
    <View className="gap-5 pt-2">
      <View className="flex-row items-center gap-4">
        <View className="min-w-0 flex-1">
          <Text className="font-sans text-[15px] text-muted-foreground-2">
            {greetingForNow()}, {firstName}
          </Text>
          <Text className="mt-1 font-sans-extrabold text-[34px] leading-10 text-foreground">
            Onde tá?
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Abrir perfil"
          accessibilityRole="button"
          className="h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-accent active:opacity-70"
          onPress={onOpenProfile}>
          {imageUrl ? (
            <AppImage
              cachePolicy="memory-disk"
              className="h-full w-full"
              contentFit="cover"
              priority="high"
              source={imageUrl}
              transition={180}
            />
          ) : (
            <Text className="font-sans-bold text-[17px] text-accent-foreground">{initial}</Text>
          )}
        </Pressable>
      </View>

      {onSearch ? (
        <Pressable
          accessibilityLabel="Buscar item, espaço ou pasta"
          accessibilityRole="button"
          className="h-12.5 flex-row items-center rounded-xl border border-border bg-white px-4.5 active:opacity-90"
          onPress={onSearch}>
          <AppIcon color={colors.primary} name="search" size={22} strokeWidth={2.2} />
          <Text className="ml-3 min-w-0 flex-1 font-sans text-[16px] text-muted-foreground-3">
            Buscar item, espaço ou pasta
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function greetingForNow(now = new Date()): string {
  const hour = now.getHours();

  if (hour < 12) {
    return 'Bom dia';
  }

  if (hour < 18) {
    return 'Boa tarde';
  }

  return 'Boa noite';
}
