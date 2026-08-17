import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

/**
 * Faixa escura do mockup. O `pb` generoso existe para o cartão do plano subir por cima dela —
 * quem posiciona o cartão é a página, com uma margem negativa equivalente.
 */
export function SubscriptionHeader() {
  return (
    <View className="bg-foreground px-6 pb-16 pt-2">
      <View className="flex-row items-center gap-3.5">
        <Pressable
          accessibilityLabel="Voltar"
          accessibilityRole="button"
          className="h-11 w-11 items-center justify-center rounded-full bg-white/10 active:opacity-70"
          hitSlop={8}
          onPress={() => router.back()}>
          <AppIcon color={colors.primaryForeground} name="back" size={20} />
        </Pressable>
        <Text className="font-sans-extrabold text-[22px] text-white">Assinatura</Text>
      </View>
    </View>
  );
}
