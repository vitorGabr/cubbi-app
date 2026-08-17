import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type NodesHomeUnlocatedCardProps = {
  count: number;
  onPress: () => void;
};

/** Tracejado de propósito: é pendência, não conteúdo guardado como os cards da lista. */
export function NodesHomeUnlocatedCard({ count, onPress }: NodesHomeUnlocatedCardProps) {
  return (
    <Pressable
      accessibilityLabel={`${count} ${count === 1 ? 'item ainda sem local' : 'itens ainda sem local'}. Organizar.`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-xl border-[1.5px] border-dashed border-border-strong p-3 active:opacity-70"
      onPress={onPress}>
      <View className="h-8 w-8 items-center justify-center rounded-[11px] bg-warning-muted">
        <AppIcon color={colors.warning} name="location-alert" size={18} strokeWidth={2.2} />
      </View>
      <Text className="min-w-0 flex-1 font-sans-medium text-[15px] text-muted-foreground">
        {count} {count === 1 ? 'item ainda sem local' : 'itens ainda sem local'}
      </Text>
      <Text className="font-sans-bold text-[15px] text-accent-foreground">Organizar</Text>
    </Pressable>
  );
}
