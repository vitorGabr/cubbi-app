import type { DraftPhoto } from '@/features/nodes/services/photo-draft';
import { AppImage } from '@/shared/components/ui/app-image';

type PhotoImageProps = {
  photo: DraftPhoto;
  className?: string;
  accessibilityLabel?: string;
};

export function PhotoImage({ photo, className, accessibilityLabel }: PhotoImageProps) {
  const saved = photo.source === 'saved';

  return (
    <AppImage
      accessibilityLabel={accessibilityLabel}
      cachePolicy={saved ? 'disk' : 'memory'}
      className={className}
      contentFit="cover"
      recyclingKey={photo.key}
      source={
        saved
          ? { uri: photo.image.url, cacheKey: `image-${photo.image.id}` }
          : { uri: photo.file.uri }
      }
      transition={120}
    />
  );
}
