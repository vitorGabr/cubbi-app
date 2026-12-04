import { router } from 'expo-router';

import type { PhotoCatalogPlace } from '@/features/photo-catalog/types/photo-catalog.types';
import { track } from '@/shared/analytics/analytics';

export function openPhotoCatalog(place: PhotoCatalogPlace): void {
  track('photo_add_used');
  router.push({
    pathname: '/photo-catalog',
    params: {
      placeId: place.id,
      placeTitle: place.title,
      placeParentId: place.parentId ?? '',
    },
  });
}
