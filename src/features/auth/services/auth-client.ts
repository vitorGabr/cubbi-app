import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { env } from '@/shared/config/env';
import {
  registerApiCookieProvider,
  registerApiSessionRecovery,
} from '@/shared/services/api-auth-cookie';

export const authClient = createAuthClient({
  baseURL: env.apiUrl,
  basePath: '/api/auth',
  plugins: [
    expoClient({
      scheme: 'ondetaapp',
      storagePrefix: 'onde-ta',
      storage: SecureStore,
    }),
  ],
});

registerApiCookieProvider(() => authClient.getCookie());

registerApiSessionRecovery(async () => {
  const { data } = await authClient.getSession({ query: { disableCookieCache: true } });

  if (data) {
    return true;
  }

  authClient.$store.notify('$sessionSignal');
  return false;
});

export type AuthSession = typeof authClient.$Infer.Session;
