import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** `page`: botão à esquerda + título alinhado. `modal`: título centralizado com divisor. */
  variant?: 'page' | 'modal';
  icon?: AppIconName;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
};

export function ScreenHeader({
  title,
  subtitle,
  variant = 'page',
  icon = 'back',
  showBack = true,
  onBack,
  right,
}: ScreenHeaderProps) {
  const goBack = onBack ?? (() => router.back());

  if (variant === 'modal') {
    return (
      <View className="min-h-14 flex-row items-center border-b border-border-soft px-6 py-4">
        {showBack ? (
          <Pressable
            accessibilityLabel="Fechar"
            accessibilityRole="button"
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70"
            hitSlop={8}
            onPress={goBack}>
            <AppIcon color={colors.mutedForeground} name={icon} size={16} />
          </Pressable>
        ) : (
          <View className="h-9 w-9" />
        )}
        <Text
          className="mx-2 min-w-0 flex-1 text-center font-sans-extrabold text-[17px] text-foreground"
          numberOfLines={1}>
          {title}
        </Text>
        <View className="h-9 w-9 items-end justify-center">{right}</View>
      </View>
    );
  }

  return (
    <View className="min-h-16 flex-row items-center gap-3.5 py-2">
      {showBack ? (
        <Pressable
          accessibilityLabel="Voltar"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-full border border-border bg-white active:opacity-70"
          hitSlop={8}
          onPress={goBack}>
          <AppIcon color={colors.mutedForeground} name={icon} size={18} />
        </Pressable>
      ) : (
        <View className="h-10 w-10" />
      )}
      <View className="min-w-0 flex-1">
        <Text className="font-sans-extrabold text-xl text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            className={cn('mt-0.5 font-sans text-[13px] text-muted-foreground-2')}
            numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
