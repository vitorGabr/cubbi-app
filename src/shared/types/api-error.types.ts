export const apiErrorCodes = [
  'assistant-rate-limited',
  'assistant-unavailable',
  'bad-request',
  'conflict',
  'forbidden',
  'internal-server-error',
  'invalid-node-image',
  'invalid-node-property',
  'invalid-parent',
  'invalid-reminder-date',
  'invalid-reminder-time',
  'invalid-reminder-timezone',
  'node-cycle-detected',
  'node-image-not-found',
  'node-image-order-mismatch',
  'node-image-upload-incomplete',
  'node-not-archived',
  'node-not-found',
  'node-property-already-exists',
  'node-property-limit-reached',
  'node-property-not-found',
  'not-found',
  'parent-archived',
  'payload-too-large',
  'plan-limit-exceeded',
  'push-device-not-found',
  'reminder-not-found',
  'request-error',
  'unauthorized',
  'user-not-found',
  'validation-error',
] as const;

export type ApiErrorCode = (typeof apiErrorCodes)[number];

export type ClientErrorCode = ApiErrorCode | 'network-error' | 'unknown-error';

export type ApiErrorDetail = {
  field?: string;
  message: string;
};

export type ApiErrorResponse = {
  statusCode: number;
  code: ApiErrorCode;
  message: string;
  path: string;
  timestamp: string;
  details?: ApiErrorDetail[];
};
