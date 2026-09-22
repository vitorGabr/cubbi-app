import { t } from '@/shared/i18n/translate';

export class AuthRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = AuthRequestError.name;
  }
}

type AuthFailure = {
  message?: string;
  code?: string;
  status?: number;
};

const TOO_MANY_REQUESTS_STATUS = 429;

const errorKeysByCode = {
  INVALID_OTP: 'auth:errors.invalidOtp',
  OTP_EXPIRED: 'auth:errors.otpExpired',
  TOO_MANY_ATTEMPTS: 'auth:errors.tooManyAttempts',
} as const;

function isKnownCode(code: string): code is keyof typeof errorKeysByCode {
  return code in errorKeysByCode;
}

export function authErrorMessage({ message, code, status }: AuthFailure): string {
  if (code === 'INVALID_EMAIL') {
    return t('auth:validation.invalidEmail');
  }

  const key = code && isKnownCode(code) ? errorKeysByCode[code] : undefined;
  if (key) {
    return t(key);
  }

  if (status === TOO_MANY_REQUESTS_STATUS) {
    return t('auth:errors.tooManyRequests');
  }

  return message || t('auth:errors.generic');
}

export function authRequestError(failure: AuthFailure): AuthRequestError {
  return new AuthRequestError(authErrorMessage(failure));
}
