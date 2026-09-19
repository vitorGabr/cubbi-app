import { expoClient } from '@better-auth/expo/client';
import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { env } from '@/shared/config/env';
import { registerApiCookieProvider } from '@/shared/services/api-auth-cookie';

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
});

registerApiCookieProvider(() => authClient.getCookie());

export type AuthSession = typeof authClient.$Infer.Session;
