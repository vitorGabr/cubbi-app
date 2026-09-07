import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { type AppIconName } from '@/shared/components/ui/app-icon';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/lib/cn';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /**
   * `page`: botão voltar numa linha, título grande abaixo (Criar conta).
   * `modal`: botão fechar à esquerda e título centralizado (Novo item, Perfil).
   * `plain`: só o título grande, sem botão (Mais).
   */
  variant?: 'page' | 'modal' | 'plain';
  icon?: AppIconName;
  showBack?: boolean;
  onBack?: () => void;
  right?: ReactNode;
  className?: string;
};

export function ScreenHeader({
  title,
  subtitle,
  variant = 'page',
  icon,
  showBack = true,
  onBack,
  right,
  className,
}: ScreenHeaderProps) {
  const goBack = onBack ?? (() => router.back());

  if (variant === 'modal') {
    return (
      <View className={cn('min-h-16 flex-row items-center py-3', className)}>
        {showBack ? (
          <IconButton accessibilityLabel="Fechar" icon={icon ?? 'close'} onPress={goBack} />
        ) : (
          <View className="h-10 w-10" />
        )}
        <Text
          className="mx-2 min-w-0 flex-1 text-center font-sans-bold text-[20px] text-foreground"
          numberOfLines={1}>
          {title}
        </Text>
        <View className="min-w-10 items-end justify-center">{right}</View>
      </View>
    );
  }

  return (
    <View className={cn('gap-6 py-3', className)}>
      {variant === 'page' ? (
        <View className="flex-row items-center justify-between">
          {showBack ? (
            <IconButton accessibilityLabel="Voltar" icon={icon ?? 'back'} onPress={goBack} />
          ) : (
            <View className="h-10 w-10" />
          )}
          {right}
        </View>
      ) : null}
      <View className="gap-1.5">
        <View className="flex-row items-center justify-between">
          <Text
            className="min-w-0 flex-1 font-sans-extrabold text-[28px] leading-8 tracking-[-0.8px] text-foreground"
            numberOfLines={2}>
            {title}
          </Text>
          {variant === 'plain' ? right : null}
        </View>
        {subtitle ? (
          <Text className="font-sans text-[15px] leading-[22px] text-muted-foreground">
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
