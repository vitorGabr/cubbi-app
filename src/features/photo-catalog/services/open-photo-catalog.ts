import { router } from 'expo-router';

import type { PhotoCatalogPlace } from '@/features/photo-catalog/types/photo-catalog.types';

export function openPhotoCatalog(place: PhotoCatalogPlace): void {
  router.push({
    pathname: '/photo-catalog',
    params: {
      placeId: place.id,
      placeTitle: place.title,
      placeParentId: place.parentId ?? '',
    },
  });
}
