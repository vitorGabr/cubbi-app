import { useEffect, useRef } from 'react';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import type { AuthStatus } from '@/features/auth/services/auth-phase';
import { recordAppSession } from '@/features/review/services/request-review';
import {
  clearPendingSignIn,
  completeSignInIfPending,
  identify,
  resetAnalytics,
  trackAppOpen,
  type AnalyticsProperties,
} from '@/shared/analytics/analytics';

export function AnalyticsBridge() {
  const { session, status } = useAuthSession();
  const previousStatus = useRef<AuthStatus | null>(null);

  useEffect(() => {
    trackAppOpen();
    recordAppSession();
  }, []);

  useEffect(() => {
    if (status === 'loading') return;

    const user = session?.user;
    if (user) {
      identify(user.id, personProperties(user));
      if (previousStatus.current === 'unauthenticated') completeSignInIfPending();
      else clearPendingSignIn();
    } else if (previousStatus.current === 'authenticated') {
      resetAnalytics();
    }

    previousStatus.current = status;
  }, [session, status]);

  return null;
}

function personProperties(user: {
  email?: string | null;
  name?: string | null;
}): AnalyticsProperties | undefined {
  const properties: AnalyticsProperties = {};
  const email = user.email?.trim();
  const name = user.name?.trim();
  if (email) properties.email = email;
  if (name) properties.name = name;
  return Object.keys(properties).length > 0 ? properties : undefined;
}
