export const apiErrorCodes = [
  'bad-request',
  'conflict',
  'forbidden',
  'internal-server-error',
  'invalid-node-image',
  'invalid-parent',
  'node-cycle-detected',
  'node-image-not-found',
  'node-image-order-mismatch',
  'node-image-upload-incomplete',
  'node-not-archived',
  'node-not-found',
  'not-found',
  'parent-archived',
  'plan-limit-exceeded',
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
