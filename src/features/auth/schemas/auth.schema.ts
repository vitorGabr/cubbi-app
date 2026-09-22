import * as v from 'valibot';

import { t } from '@/shared/i18n/translate';

export const EMAIL_SIGN_IN_CODE_LENGTH = 6;

const emailSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.email(() => t('auth:validation.invalidEmail')),
);
const nameSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(2, () => t('auth:validation.nameRequired')),
);
const emailSignInCodeSchema = v.pipe(
  v.string(),
  v.digits(() => t('auth:validation.invalidCode')),
  v.length(EMAIL_SIGN_IN_CODE_LENGTH, () => t('auth:validation.invalidCode')),
);

export const emailSignInSchema = v.object({
  email: emailSchema,
});

export const emailSignInVerificationSchema = v.object({
  email: emailSchema,
  code: emailSignInCodeSchema,
});

export const updateUserSchema = v.object({
  name: nameSchema,
});

export type EmailSignInInput = v.InferOutput<typeof emailSignInSchema>;
export type EmailSignInVerificationInput = v.InferOutput<typeof emailSignInVerificationSchema>;
export type UpdateUserInput = v.InferOutput<typeof updateUserSchema>;
