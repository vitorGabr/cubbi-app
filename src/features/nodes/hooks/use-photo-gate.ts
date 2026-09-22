import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { type PhotoSlot, photoSlotFor } from '@/features/subscriptions/services/plan-access';

export function openPhotosPaywall(): void {
  router.push({ pathname: '/subscription', params: { reason: 'photos' } });
}

/** Decide se cabe mais uma foto no item e, se não couber, leva ao plano ou avisa do limite. */
export function usePhotoGate() {
  const { t } = useTranslation(['nodes', 'common']);
  const access = usePlanAccess();

  function slotFor(photoCount: number): PhotoSlot {
    if (access.isLoading && !access.isPremium) {
      return 'available';
    }

    return photoSlotFor(photoCount, access);
  }

  return {
    imagesPerNode: access.imagesPerNode,
    isPremium: access.isPremium,
    canAdd: (photoCount: number) => !(access.isPremium && photoCount >= access.imagesPerNode),
    needsPremium: (photoCount: number) => slotFor(photoCount) === 'premium-required',
    remainingSlots: (photoCount: number) => Math.max(access.imagesPerNode - photoCount, 0),
    requestSlot: (photoCount: number): boolean => {
      const slot = slotFor(photoCount);

      if (slot === 'premium-required') {
        openPhotosPaywall();
      } else if (slot === 'limit-reached') {
        Alert.alert(
          t('nodes:photos.limitTitle'),
          t('nodes:photos.limitBody', { max: access.imagesPerNode }),
        );
      }

      return slot === 'available';
    },
  };
}
