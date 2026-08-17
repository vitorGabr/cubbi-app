import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type NodesHomeHeaderProps = {
  firstName: string;
  initial: string;
  itemCount: number;
  placeCount: number;
  folderCount: number;
  onOpenProfile: () => void;
  onSearch?: () => void;
};

export function NodesHomeHeader({
  firstName,
  initial,
  itemCount,
  placeCount,
  folderCount,
  onOpenProfile,
  onSearch,
}: NodesHomeHeaderProps) {
  return (
    <View className="gap-6 bg-foreground px-6 pb-7 pt-3">
      <View className="flex-row items-center justify-between">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-sans text-[15px] text-white/60">
            {greetingForNow()}, {firstName}
          </Text>
          <Text className="font-sans-extrabold text-[30px] leading-10 text-white">
            Tudo no lugar.
          </Text>
          <Text className="font-sans text-sm text-white/60">
            {pluralize(itemCount, 'item', 'itens')} · {pluralize(placeCount, 'espaço', 'espaços')} ·{' '}
            {pluralize(folderCount, 'pasta', 'pastas')}
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Abrir perfil"
          accessibilityRole="button"
          className="h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/10 active:opacity-70"
          onPress={onOpenProfile}>
          <Text className="font-sans-bold text-lg text-white">{initial}</Text>
        </Pressable>
      </View>

      {onSearch ? (
        <Pressable
          accessibilityLabel="Buscar item ou local"
          accessibilityRole="button"
          className="h-14 flex-row items-center gap-3 rounded-xl bg-white px-4 active:opacity-90"
          onPress={onSearch}>
          <AppIcon color={colors.mutedForeground3} name="search" size={21} />
          <Text className="min-w-0 flex-1 font-sans text-[16px] text-muted-foreground-3">
            Onde tá...?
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

function pluralize(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}
