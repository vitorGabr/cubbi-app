import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AppImage } from '@/shared/components/ui/app-image';
import { initialsFor } from '@/shared/components/ui/avatar-utils';
import { cn } from '@/shared/lib/cn';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

type AvatarProps = {
  name: string;
  imageUri?: string | null;
  size?: AvatarSize;
  className?: string;
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-[54px] w-[54px]',
  xl: 'h-[120px] w-[120px]',
};

const textClasses: Record<AvatarSize, string> = {
  sm: 'text-xs',
  md: 'text-base',
  lg: 'text-xl',
  xl: 'text-[44px]',
};

export function Avatar({ name, imageUri, size = 'lg', className }: AvatarProps) {
  const { t } = useTranslation('ui');

  return (
    <View
      accessibilityLabel={t('avatar.label', { name })}
      className={cn(
        'items-center justify-center overflow-hidden rounded-full bg-primary',
        sizeClasses[size],
        className,
      )}>
      {imageUri ? (
        <AppImage
          cachePolicy="disk"
          className="h-full w-full"
          contentFit="cover"
          source={{ uri: imageUri }}
        />
      ) : (
        <Text className={cn('font-sans-extrabold text-primary-foreground', textClasses[size])}>
          {initialsFor(name)}
        </Text>
      )}
    </View>
  );
}
