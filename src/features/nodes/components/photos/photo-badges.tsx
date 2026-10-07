import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type BadgeSize = 'sm' | 'md';

export function CoverBadge({ size = 'md' }: { size?: BadgeSize }) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View
      className={cn(
        'absolute bg-primary',
        size === 'sm'
          ? 'bottom-[3px] left-[3px] rounded-full px-1.25 py-0.5'
          : 'bottom-2.5 left-2.5 rounded-full px-2 py-1',
      )}
      pointerEvents="none">
      <Text
        className={cn(
          'font-sans-extrabold tracking-wider text-primary-foreground',
          size === 'sm' ? 'text-3xs' : 'text-2xs',
        )}>
        {t('nodes:photos.cover')}
      </Text>
    </View>
  );
}

/** Selo que fica por cima da borda de um bloco pequeno, centralizado e sem quebrar a palavra. */
export function PremiumBadge() {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className="absolute -left-3 -right-3 -top-2 items-center" pointerEvents="none">
      <View className="rounded-full bg-primary px-1.5 py-0.5">
        <Text
          className="font-sans-extrabold text-4xs tracking-wider text-primary-foreground"
          numberOfLines={1}>
          {t('nodes:photos.premium')}
        </Text>
      </View>
    </View>
  );
}

/** × escuro do design. Só o desenho: quem usa decide onde fica e o que o toque faz. */
export function RemoveBadge({ size = 'md' }: { size?: BadgeSize }) {
  return (
    <View
      className={cn(
        'items-center justify-center rounded-full bg-camera-ink',
        size === 'sm' ? 'h-[22px] w-[22px] border-2 border-white' : 'h-7 w-7',
      )}
      pointerEvents="none">
      <AppIcon color="#FFFFFF" name="close" size={size === 'sm' ? 12 : 16} strokeWidth={3} />
    </View>
  );
}
