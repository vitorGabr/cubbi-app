import { Spinner } from 'panelui-native/components/spinner';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { BrandLogo } from '@/shared/components/ui/brand-logo';
import { colors } from '@/shared/design/theme';

type PaywallHeroProps = {
  onClose: () => void;
  onRestore: () => void;
  restoring: boolean;
};

/**
 * Faixa verde do topo. O `pb` folgado é para o cartão branco subir por cima dela — quem
 * posiciona o cartão é a página, com margem negativa equivalente.
 */
export function PaywallHero({ onClose, onRestore, restoring }: PaywallHeroProps) {
  return (
    <View className="overflow-hidden bg-primary px-6 pb-16 pt-2">
      {/* Círculos translúcidos do mockup: só decoração, ficam atrás do texto. */}
      <View className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/10" />
      <View className="absolute -bottom-10 -left-20 h-56 w-56 rounded-full bg-white/10" />

      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityLabel="Fechar"
          accessibilityRole="button"
          className="h-11 w-11 items-center justify-center rounded-full bg-white/15 active:opacity-70"
          hitSlop={8}
          onPress={onClose}>
          <AppIcon color={colors.primaryForeground} name="close" size={20} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: restoring, disabled: restoring }}
          className="flex-row items-center gap-2 active:opacity-70"
          disabled={restoring}
          hitSlop={8}
          onPress={onRestore}>
          {restoring ? <Spinner className="border-white/30 border-t-white" size="sm" /> : null}
          <Text className="font-sans-bold text-[15px] text-white">Restaurar compra</Text>
        </Pressable>
      </View>

      <View className="mt-8 flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-md bg-white">
          <BrandLogo color={colors.primary} size={26} />
        </View>
        <Text className="font-sans-extrabold text-[15px] tracking-[2px] text-white">PREMIUM</Text>
      </View>

      <Text className="mt-4 font-sans-extrabold text-[36px] leading-10.5 tracking-[-1px] text-white">
        Nunca mais perca{'\n'}nada em casa
      </Text>
      <Text className="mt-3 font-sans text-[17px] leading-6 text-white/85">
        Cem vezes mais espaço para cadastrar tudo o que você guarda.
      </Text>
    </View>
  );
}
