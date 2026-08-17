import { useEffect } from 'react';

import { configureRevenueCat } from '@/features/subscriptions/services/revenuecat';

export function useRevenueCatSession(userId: string | null | undefined): void {
  useEffect(() => {
    if (userId === undefined) {
      return;
    }

    void configureRevenueCat(userId).catch(() => undefined);
  }, [userId]);
}
