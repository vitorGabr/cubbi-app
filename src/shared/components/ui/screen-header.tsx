import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { type AppIconName } from '@/shared/components/ui/app-icon';
import { IconButton } from '@/shared/components/ui/icon-button';
import { type HeaderAction, NativeHeader } from '@/shared/components/ui/native-header';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

type ScreenHeaderAction = Omit<HeaderAction, 'icon'>;

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;

  variant?: 'page' | 'modal' | 'plain';
  icon?: AppIconName;
  showBack?: boolean;
  action?: ScreenHeaderAction;
  className?: string;
};

export function ScreenHeader({
  title,
  subtitle,
  variant = 'page',
  icon,
  showBack = true,
  action,
  className,
}: ScreenHeaderProps) {
  const { t } = useTranslation('ui');

  if (hasNativeHeader) {
    return (
      <>
        <NativeHeader
          actions={action ? [action] : undefined}
          hideBack={!showBack}
          large={variant !== 'modal'}
          title={title}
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
          <View className="h-10 w-10" />
        )}
        <Text
          className="mx-2 min-w-0 flex-1 text-center font-sans-bold text-xl text-foreground"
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
            <IconButton
              accessibilityLabel={t('screenHeader.back')}
              icon={icon ?? 'back'}
              onPress={() => router.back()}
            />
          ) : (
            <View className="h-10 w-10" />
          )}
          {right}
        </View>
      ) : null}
      <View className="gap-1.5">
        <View className="flex-row items-center justify-between">
          <Text
            numberOfLines={2}
            className={cn(
              'min-w-0 flex-1 font-sans-extrabold tracking-tighter text-foreground',
              variant === 'plain' ? 'text-3xl leading-7.5' : 'text-4xl leading-8',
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
          action.disabled ? 'text-muted-foreground-3' : 'text-primary',
        )}>
        {action.label}
      </Text>
    </Pressable>
  );
}
