import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type NodesHomeUnlocatedCardProps = {
  count: number;
  onPress: () => void;
};

export function NodesHomeUnlocatedCard({ count, onPress }: NodesHomeUnlocatedCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-xl border border-border bg-white p-4 active:opacity-80"
      onPress={onPress}>
      <View className="h-12 w-12 items-center justify-center rounded-full bg-accent">
        <AppIcon color={colors.accentForeground} name="location-off" size={22} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[16px] text-foreground">
          {count} {count === 1 ? 'item sem local' : 'itens sem local'}
        </Text>
        <Text className="font-sans text-sm text-muted-foreground-3">
          Leva 1 minuto para organizar.
        </Text>
      </View>
      <Text className="font-sans-bold text-sm text-accent-foreground">Organizar</Text>
    </Pressable>
  );
}
