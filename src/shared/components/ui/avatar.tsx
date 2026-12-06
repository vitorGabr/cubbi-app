import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AppImage } from '@/shared/components/ui/app-image';
import { initialsFor } from '@/shared/components/ui/avatar-utils';
import { cn } from '@/shared/lib/cn';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
type AvatarVariant = 'filled' | 'outline';

type AvatarProps = {
  name: string;
  imageUri?: string | null;
  size?: AvatarSize;
  variant?: AvatarVariant;
  className?: string;
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-[54px] w-[54px]',
  xl: 'h-[120px] w-[120px]',
};

const variantClasses: Record<AvatarVariant, { container: string; text: string }> = {
  filled: { container: 'bg-primary', text: 'font-sans-extrabold text-primary-foreground' },
  outline: {
    container: 'border border-border bg-input',
    text: 'font-sans-semibold text-foreground',
  },
};

const textClasses: Record<AvatarSize, string> = {
  sm: 'text-xs',
  md: 'text-base',
  lg: 'text-xl',
  xl: 'text-[44px]',
};

export function Avatar({
  name,
  imageUri,
  size = 'lg',
  variant = 'filled',
  className,
}: AvatarProps) {
  const { t } = useTranslation('ui');

  return (
    <View
      accessibilityLabel={t('avatar.label', { name })}
      className={cn(
        'items-center justify-center overflow-hidden rounded-full',
        variantClasses[variant].container,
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
        <Text className={cn(variantClasses[variant].text, textClasses[size])}>
          {initialsFor(name)}
        </Text>
      )}
    </View>
  );
}
