import * as v from 'valibot';

export const EMAIL_SIGN_IN_CODE_LENGTH = 6;

const emailSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.email('Informe um e-mail válido.'),
);
const nameSchema = v.pipe(v.string(), v.trim(), v.minLength(2, 'Informe seu nome.'));
const emailSignInCodeSchema = v.pipe(
  v.string(),
  v.digits('Informe o código de 6 dígitos.'),
  v.length(EMAIL_SIGN_IN_CODE_LENGTH, 'Informe o código de 6 dígitos.'),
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
