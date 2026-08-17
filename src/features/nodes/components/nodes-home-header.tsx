import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors, shadows } from '@/shared/design/theme';

type NodesHomeHeaderProps = {
  firstName: string;
  initial: string;
  onOpenProfile: () => void;
  onSearch?: () => void;
};

export function NodesHomeHeader({
  firstName,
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
          className="h-11 w-11 items-center justify-center rounded-full bg-accent active:opacity-70"
          onPress={onOpenProfile}>
          <Text className="font-sans-bold text-[17px] text-accent-foreground">{initial}</Text>
        </Pressable>
      </View>

      {onSearch ? (
        <Pressable
          accessibilityLabel="Buscar item, espaço ou pasta"
          accessibilityRole="button"
          className="h-12.5 flex-row items-center rounded-xl bg-white px-4.5 active:opacity-90"
          style={{ boxShadow: shadows.card }}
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
