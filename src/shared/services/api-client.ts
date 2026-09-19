import { create, isAxiosError, type InternalAxiosRequestConfig } from 'axios';

import { env } from '@/shared/config/env';
import { getApiAuthCookie, recoverApiSession } from '@/shared/services/api-auth-cookie';
import { normalizeApiError } from '@/shared/services/api-error';

type RetryableRequestConfig = InternalAxiosRequestConfig & { sessionRetried?: boolean };

export const apiClient = create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const cookie = await getApiAuthCookie();

  if (cookie) {
    config.headers.set('Cookie', cookie);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const config = isAxiosError(error)
      ? (error.config as RetryableRequestConfig | undefined)
      : undefined;

    if (isAxiosError(error) && error.response?.status === 401 && config && !config.sessionRetried) {
      config.sessionRetried = true;

      if (await recoverApiSession()) {
        return apiClient.request(config);
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
