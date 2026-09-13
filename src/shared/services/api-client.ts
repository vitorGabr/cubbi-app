import { create } from 'axios';

import { env } from '@/shared/config/env';
import { getApiAuthCookie } from '@/shared/services/api-auth-cookie';
import { normalizeApiError } from '@/shared/services/api-error';

export const apiClient = create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  withCredentials: process.env.EXPO_OS === 'web',
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  if (process.env.EXPO_OS !== 'web') {
    const cookie = await getApiAuthCookie();

    if (cookie) {
      config.headers.set('Cookie', cookie);
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeApiError(error)),
);
