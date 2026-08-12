import { Text, View } from 'react-native';

import { AppImage } from '@/shared/components/ui/app-image';
import { shadows } from '@/shared/design/theme';

type ProfileAvatarProps = {
  name: string;
  imageUrl: string | null;
};

export function ProfileAvatar({ name, imageUrl }: ProfileAvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <View
      accessibilityLabel={`Foto de ${name}`}
      accessibilityRole="image"
      className="h-24 w-24 items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-accent"
      style={{ boxShadow: shadows.float }}>
      {imageUrl ? (
        <AppImage
          cachePolicy="memory-disk"
          className="h-full w-full"
          contentFit="cover"
          source={imageUrl}
          transition={180}
        />
      ) : (
        <Text className="font-sans-extrabold text-[34px] text-accent-foreground">{initial}</Text>
      )}
    </View>
  );
}
