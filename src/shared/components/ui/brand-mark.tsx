import { Text, View } from 'react-native';

import { BrandLogo, BrandSquiggle } from '@/shared/components/ui/brand-logo';
import { colors, shadows } from '@/shared/design/theme';
import { classNames } from '@/shared/lib/class-names';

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
        className={classNames(
          'h-13 w-13 -rotate-6 items-center justify-center rounded-sheet',
          inverted ? 'bg-white' : 'bg-brand-soft',
        )}>
        <BrandLogo color={colors.brand} size={30} dotColor={colors.surface} />
      </View>
    );
  }

  return (
    <View className="items-center gap-6">
      <View
        className="h-31 w-31 -rotate-6 items-center justify-center rounded-[38px] bg-white"
        style={{ boxShadow: '0 14px 32px rgba(0,0,0,0.22)' }}>
        <BrandLogo color={colors.brand} size={62} />
      </View>

      <View className="items-center gap-3.5">
        <View className="flex-row items-center gap-3">
          <Text
            className={classNames(
              'font-jakarta-extrabold text-[46px] leading-[52px] -tracking-[1px]',
              inverted ? 'text-white' : 'text-ink',
            )}>
            Onde
          </Text>
          <View
            className={classNames(
              '-rotate-3 rounded-[18px] px-4 pb-1.5',
              inverted ? 'bg-white' : 'bg-brand',
            )}
            style={{ boxShadow: shadows.float }}>
            <Text
              className={classNames(
                'font-jakarta-extrabold text-[44px] leading-[54px] -tracking-[1px]',
                inverted ? 'text-brand' : 'text-white',
              )}>
              tá?
            </Text>
          </View>
        </View>
        {squiggle && (
          <BrandSquiggle color={inverted ? 'rgba(255,255,255,0.7)' : colors.brandBorder} />
        )}
      </View>
    </View>
  );
}
