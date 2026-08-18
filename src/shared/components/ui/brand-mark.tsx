import { Text, View } from 'react-native';

import { BrandLogo, BrandSquiggle } from '@/shared/components/ui/brand-logo';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type BrandMarkProps = {
  /** Só o glifo, sem o logotipo escrito. */
  compact?: boolean;
  /** Sobre fundo verde: ladrilho branco e texto branco. */
  inverted?: boolean;
  /** Rabisco decorativo abaixo do logotipo. */
  squiggle?: boolean;
};

export function BrandMark({ compact = false, inverted = false, squiggle = false }: BrandMarkProps) {
  if (compact) {
    return (
      <View
        className={cn(
          'h-13 w-13 -rotate-6 items-center justify-center rounded-2xl',
          inverted ? 'bg-white' : 'bg-accent',
        )}>
        <BrandLogo color={colors.primary} size={30} dotColor={colors.primaryForeground} />
      </View>
    );
  }

  return (
    <View className="items-center gap-6">
      <View className="h-31 w-31 -rotate-6 items-center justify-center rounded-[38px] border border-border bg-white">
        <BrandLogo color={colors.primary} size={62} />
      </View>

      <View className="items-center gap-3.5">
        <View className="flex-row items-center gap-3">
          <Text
            className={cn(
              'font-sans-extrabold text-[46px] leading-[52px] -tracking-[1px]',
              inverted ? 'text-white' : 'text-foreground',
            )}>
            Onde
          </Text>
          <View
            className={cn(
              '-rotate-3 rounded-[18px] border px-4 pb-1.5',
              inverted ? 'border-white bg-white' : 'border-primary bg-primary',
            )}>
            <Text
              className={cn(
                'font-sans-extrabold text-[44px] leading-[54px] -tracking-[1px]',
                inverted ? 'text-primary' : 'text-white',
              )}>
              tá?
            </Text>
          </View>
        </View>
        {squiggle && (
          <BrandSquiggle color={inverted ? 'rgba(255,255,255,0.7)' : colors.accentBorder} />
        )}
      </View>
    </View>
  );
}
