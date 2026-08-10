import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { classNames } from '@/shared/lib/class-names';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** `page`: botão à esquerda + título alinhado. `modal`: título centralizado com divisor. */
  variant?: 'page' | 'modal';
  icon?: AppIconName;
  onBack?: () => void;
  right?: React.ReactNode;
};

export function ScreenHeader({
  title,
  subtitle,
  variant = 'page',
  icon = 'back',
  onBack,
  right,
}: ScreenHeaderProps) {
  const goBack = onBack ?? (() => router.back());

  if (variant === 'modal') {
    return (
      <View className="min-h-14 flex-row items-center border-b border-line-soft px-6 py-4">
        <Pressable
          accessibilityLabel="Fechar"
          accessibilityRole="button"
          className="h-9 w-9 items-center justify-center rounded-full bg-surface-muted active:opacity-70"
          hitSlop={8}
          onPress={goBack}>
          <AppIcon color={colors.label} name={icon} size={16} />
        </Pressable>
        <Text
          className="mx-2 min-w-0 flex-1 text-center font-jakarta-extrabold text-[17px] text-ink"
          numberOfLines={1}>
          {title}
        </Text>
        <View className="h-9 w-9 items-end justify-center">{right}</View>
      </View>
    );
  }

  return (
    <View className="min-h-16 flex-row items-center gap-3.5 py-2">
      <Pressable
        accessibilityLabel="Voltar"
        accessibilityRole="button"
        className="h-10 w-10 items-center justify-center rounded-full border border-line bg-white active:opacity-70"
        hitSlop={8}
        onPress={goBack}>
        <AppIcon color={colors.label} name={icon} size={18} />
      </Pressable>
      <View className="min-w-0 flex-1">
        <Text className="font-jakarta-extrabold text-xl text-ink" numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text
            className={classNames('mt-0.5 font-jakarta text-[13px] text-muted')}
            numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}
