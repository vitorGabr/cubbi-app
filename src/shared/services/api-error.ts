import { isAxiosError } from 'axios';

import { t } from '@/shared/i18n/translate';
import {
  apiErrorCodes,
  type ApiErrorDetail,
  type ApiErrorResponse,
  type ClientErrorCode,
} from '@/shared/types/api-error.types';

export class ApiRequestError extends Error {
  readonly statusCode: number;
  readonly code: ClientErrorCode;
  readonly details?: readonly ApiErrorDetail[];

  constructor(options: {
    statusCode: number;
    code: ClientErrorCode;
    message: string;
    details?: readonly ApiErrorDetail[];
    cause?: unknown;
  }) {
    super(options.message, { cause: options.cause });
    this.name = ApiRequestError.name;
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
  }
}

export function normalizeApiError(error: unknown): ApiRequestError {
  if (error instanceof ApiRequestError) {
    return error;
  }
  if (!isAxiosError(error)) {
    return new ApiRequestError({
      statusCode: 0,
      code: 'unknown-error',
      message: t('errors:unknown'),
      cause: error,
    });
  }

  if (!error.response) {
    return new ApiRequestError({
      statusCode: 0,
      code: 'network-error',
      message: t('errors:network'),
      cause: error,
    });
  }

  const data = error.response.data;

  if (isApiErrorResponse(data)) {
    return new ApiRequestError({
      statusCode: data.statusCode,
      code: data.code,
      message: data.message,
      details: data.details,
      cause: error,
    });
  }

  return new ApiRequestError({
    statusCode: error.response.status,
    code: error.response.status === 401 ? 'unauthorized' : 'request-error',
    message: error.response.status >= 500 ? t('errors:server') : t('errors:unknown'),
    cause: error,
  });
}

export function getApiErrorMessage(error: unknown): string {
  const normalized = normalizeApiError(error);

  if (normalized.code === 'plan-limit-exceeded') {
    return planLimitMessage(normalized.details);
  }

  return t(`errors:codes.${normalized.code}`);
}

const PLAN_LIMIT_FIELDS = ['imagesPerNode', 'nodes'] as const;

type PlanLimitField = (typeof PLAN_LIMIT_FIELDS)[number];

function planLimitMessage(details: readonly ApiErrorDetail[] | undefined): string {
  const field =
    details
      ?.map((detail) => detail.field)
      .find((candidate): candidate is PlanLimitField =>
        PLAN_LIMIT_FIELDS.some((known) => known === candidate),
      ) ?? 'default';

  return t(`errors:planLimit.${field}`);
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.statusCode === 'number' &&
    typeof value.code === 'string' &&
    apiErrorCodes.some((code) => code === value.code) &&
    typeof value.message === 'string' &&
    typeof value.path === 'string' &&
    typeof value.timestamp === 'string' &&
    (value.details === undefined ||
      (Array.isArray(value.details) && value.details.every(isApiErrorDetail)))
  );
}

function isApiErrorDetail(value: unknown): value is ApiErrorDetail {
  return (
    isRecord(value) &&
    typeof value.message === 'string' &&
    (value.field === undefined || typeof value.field === 'string')
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
