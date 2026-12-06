import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { type AppIconName } from '@/shared/components/ui/app-icon';
import { IconButton } from '@/shared/components/ui/icon-button';
import { type HeaderAction, NativeHeader } from '@/shared/components/ui/native-header';
import type { NativeIconName } from '@/shared/components/ui/native-icons';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

type ScreenHeaderAction = Omit<HeaderAction, 'icon'> & {
  icon?: NativeIconName & AppIconName;
};

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;

  variant?: 'page' | 'modal' | 'plain';
  icon?: AppIconName;
  showBack?: boolean;
  action?: ScreenHeaderAction;
  inline?: boolean;
  className?: string;
};

export function ScreenHeader({
  title,
  subtitle,
  variant = 'page',
  icon,
  showBack = true,
  action,
  inline = false,
  className,
}: ScreenHeaderProps) {
  const { t } = useTranslation('ui');

  if (hasNativeHeader) {
    return (
      <>
        <NativeHeader
          actions={action ? [action] : undefined}
          hideBack={!showBack}
          large={!inline && variant !== 'modal'}
          title={inline ? undefined : title}
          left={
            inline ? (
              <Text
                className="font-sans-semibold text-2xl tracking-tight text-foreground"
                numberOfLines={1}>
                {title}
              </Text>
            ) : undefined
          }
        />
        {subtitle ? (
          <Text
            className={cn('font-sans text-subhead leading-5.5 text-muted-foreground', className)}>
            {subtitle}
          </Text>
        ) : null}
      </>
    );
  }

  const right = action ? <ScreenHeaderActionButton action={action} /> : null;

  if (variant === 'modal') {
    return (
      <View className={cn('min-h-16 flex-row items-center py-3', className)}>
        {showBack ? (
          <IconButton
            accessibilityLabel={t('screenHeader.close')}
            icon={icon ?? 'close'}
            onPress={() => router.back()}
          />
        ) : (
          <View className="h-11 w-11" />
        )}
        <Text
          className="mx-2 min-w-0 flex-1 text-center font-sans-semibold text-body text-foreground"
          numberOfLines={1}>
          {title}
        </Text>
        <View className="min-w-11 items-end justify-center">{right}</View>
      </View>
    );
  }

  return (
    <View className={cn('gap-6 py-3', className)}>
      {variant === 'page' ? (
        <View className="flex-row items-center justify-between">
          {showBack ? (
            <IconButton
              accessibilityLabel={t('screenHeader.back')}
              icon={icon ?? 'back'}
              onPress={() => router.back()}
            />
          ) : (
            <View className="h-11 w-11" />
          )}
          {right}
        </View>
      ) : null}
      <View className="gap-1.5">
        <View className="flex-row items-center justify-between">
          <Text
            numberOfLines={2}
            className={cn(
              'min-w-0 flex-1 font-sans-semibold tracking-tight text-foreground',
              variant === 'plain' ? 'text-3xl leading-8' : 'text-4xl leading-8.5',
            )}>
            {title}
          </Text>
          {variant === 'plain' ? right : null}
        </View>
        {subtitle ? (
          <Text className="font-sans text-subhead leading-5.5 text-muted-foreground">
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function ScreenHeaderActionButton({ action }: { action: ScreenHeaderAction }) {
  if (action.icon) {
    return (
      <IconButton
        accessibilityLabel={action.label}
        colorClassName="accent-foreground"
        disabled={action.disabled}
        icon={action.icon}
        variant="ghost"
        onPress={action.onPress}
      />
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!action.disabled }}
      disabled={action.disabled}
      hitSlop={8}
      onPress={action.onPress}>
      <Text
        className={cn(
          'font-sans-semibold text-subhead',
          action.disabled ? 'text-muted-foreground-3' : 'text-foreground',
        )}>
        {action.label}
      </Text>
    </Pressable>
  );
}
