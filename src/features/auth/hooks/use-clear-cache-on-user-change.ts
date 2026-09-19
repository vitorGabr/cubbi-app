import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

export function useClearCacheOnUserChange(userId: string | null | undefined): void {
  const queryClient = useQueryClient();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (userId === undefined) {
      return;
    }

    const previous = previousUserId.current;
    previousUserId.current = userId;

    if (typeof previous === 'string' && previous !== userId) {
      queryClient.clear();
    }
  }, [queryClient, userId]);
}
