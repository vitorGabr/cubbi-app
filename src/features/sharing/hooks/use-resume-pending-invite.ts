import { router, usePathname, useSegments } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';

import { inviteHref } from '@/features/sharing/services/invite-link';
import {
  clearPendingInvite,
  getPendingInvite,
  subscribeToPendingInvite,
} from '@/features/sharing/services/pending-invite';

export function useResumePendingInvite(canOpenApp: boolean): void {
  const pendingInvite = useSyncExternalStore(
    subscribeToPendingInvite,
    getPendingInvite,
    getPendingInvite,
  );
  const [rootSegment] = useSegments();
  const pathname = usePathname();
  const isInApp = rootSegment === '(app)';

  useEffect(() => {
    if (!pendingInvite || !canOpenApp || !isInApp) {
      return;
    }

    clearPendingInvite();
    const href = inviteHref(pendingInvite);
    if (pathname !== href) {
      router.push(href);
    }
  }, [canOpenApp, isInApp, pathname, pendingInvite]);
}
