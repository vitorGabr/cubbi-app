import { useIsRestoring, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { belongsToAnotherUser } from '@/features/auth/services/cache-owner';
import { readCacheOwner, writeCacheOwner } from '@/features/auth/services/cache-owner-storage';
import { discardCachedData } from '@/features/auth/services/discard-cached-data';

export function useClearCacheOnUserChange(userId: string | null | undefined): void {
  const queryClient = useQueryClient();
  const isRestoring = useIsRestoring();

  useEffect(() => {
    if (userId === undefined || isRestoring) {
      return;
    }

    if (belongsToAnotherUser(readCacheOwner(), userId)) {
      discardCachedData(queryClient);
      writeCacheOwner(userId);
    }
  }, [isRestoring, queryClient, userId]);
}
