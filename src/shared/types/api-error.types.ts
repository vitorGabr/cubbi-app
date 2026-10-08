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
  'invalid-photo-scan',
  'invalid-reminder-date',
  'invalid-reminder-time',
  'invalid-reminder-timezone',
  'invalid-share-node',
  'node-cycle-detected',
  'node-image-not-found',
  'node-image-order-mismatch',
  'node-image-upload-incomplete',
  'node-not-found',
  'node-property-already-exists',
  'node-property-limit-reached',
  'node-property-not-found',
  'not-found',
  'photo-catalog-unavailable',
  'photo-scan-incomplete',
  'payload-too-large',
  'plan-limit-exceeded',
  'push-device-not-found',
  'reminder-not-found',
  'request-error',
  'share-access-denied',
  'share-already-exists',
  'share-invite-not-found',
  'share-invite-unavailable',
  'share-member-not-found',
  'share-not-found',
  'share-request-not-found',
  'loan-already-active',
  'loan-not-found',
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
