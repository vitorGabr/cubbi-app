import { create, isAxiosError, type InternalAxiosRequestConfig } from 'axios';

import { getDeviceTimezone } from '@/shared/lib/device-timezone';
import { env } from '@/shared/config/env';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';
import {
  getApiAuthCookie,
  getApiSessionUserId,
  recoverApiSession,
} from '@/shared/services/api-auth-cookie';
import { ApiRequestError, normalizeApiError } from '@/shared/services/api-error';

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  sessionRetried?: boolean;
  sessionUserId?: string;
};

export const apiClient = create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config: RetryableRequestConfig) => {
  const cookie = await getApiAuthCookie();

  config.sessionUserId ??= getApiSessionUserId();

  if (config.sessionRetried && config.sessionUserId !== getApiSessionUserId()) {
    throw sessionChangedError();
  }
  config.headers.set('Accept-Language', getLocale());
  config.headers.set('X-Timezone', getDeviceTimezone());

  if (cookie) {
    config.headers.set('Cookie', cookie);
  } else {
    config.headers.delete('Cookie');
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

      if (await recoverApiSession(config.sessionUserId)) {
        return apiClient.request(config);
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);

function sessionChangedError(): ApiRequestError {
  return new ApiRequestError({
    statusCode: 401,
    code: 'unauthorized',
    message: t('errors:sessionChanged'),
  });
}
