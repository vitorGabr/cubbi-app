import { Text, View } from 'react-native';

import { AppImage } from '@/shared/components/ui/app-image';
import { cn } from '@/shared/lib/cn';

type AvatarSize = 'md' | 'lg' | 'xl';

type AvatarProps = {
  name: string;
  imageUri?: string | null;
  size?: AvatarSize;
  className?: string;
};

const sizeClasses: Record<AvatarSize, string> = {
  md: 'h-11 w-11',
  lg: 'h-[54px] w-[54px]',
  xl: 'h-[120px] w-[120px]',
};

const textClasses: Record<AvatarSize, string> = {
  md: 'text-[16px]',
  lg: 'text-[20px]',
  xl: 'text-[44px]',
};

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export function Avatar({ name, imageUri, size = 'lg', className }: AvatarProps) {
  return (
    <View
      accessibilityLabel={`Avatar de ${name}`}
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
