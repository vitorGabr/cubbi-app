import { useEffect } from 'react';

import { configureRevenueCat } from '@/features/subscriptions/services/revenuecat';

export function useRevenueCatSession(userId: string | null): void {
  useEffect(() => {
    void configureRevenueCat(userId).catch(() => undefined);
  }, [userId]);
}
