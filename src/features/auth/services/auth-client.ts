import { expoClient } from '@better-auth/expo/client';
import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { env } from '@/shared/config/env';
import { getLocale } from '@/shared/i18n/locale-preference';
import {
  registerApiCookieProvider,
  registerApiSessionRecovery,
  registerApiSessionUserProvider,
} from '@/shared/services/api-auth-cookie';

const SESSION_RECOVERY_TIMEOUT_MS = 15_000;

export const authClient = createAuthClient({
  baseURL: env.apiUrl,
  basePath: '/api/auth',
  plugins: [
    expoClient({
      scheme: 'ondetaapp',
      storagePrefix: 'onde-ta',
      storage: SecureStore,
    }),
    emailOTPClient(),
  ],
  fetchOptions: {
    onRequest: (context) => {
      context.headers.set('Accept-Language', getLocale());
    },
  },
});

registerApiCookieProvider(() => authClient.getCookie());

registerApiSessionUserProvider(() => authClient.$store.atoms.session.get().data?.user.id);

registerApiSessionRecovery(async () => {
  const { data } = await authClient.getSession({
    query: { disableCookieCache: true },
    fetchOptions: { timeout: SESSION_RECOVERY_TIMEOUT_MS },
  });

  if (data) {
    return data.user.id;
  }

  authClient.$store.notify('$sessionSignal');
  return undefined;
});

export type AuthSession = typeof authClient.$Infer.Session;
