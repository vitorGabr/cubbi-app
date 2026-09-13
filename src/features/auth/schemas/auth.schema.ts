import * as v from 'valibot';

const emailSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.email('Informe um e-mail válido.'),
);
const passwordSchema = v.pipe(
  v.string(),
  v.minLength(6, 'A senha deve ter pelo menos 6 caracteres.'),
);
const nameSchema = v.pipe(v.string(), v.trim(), v.minLength(2, 'Informe seu nome.'));

export const signInSchema = v.object({
  email: emailSchema,
  password: passwordSchema,
});

export const signUpSchema = v.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const updateUserSchema = v.object({
  name: nameSchema,
});

export const changePasswordSchema = v.pipe(
  v.object({
    currentPassword: v.pipe(v.string(), v.minLength(1, 'Informe sua senha atual.')),
    newPassword: passwordSchema,
    confirmPassword: v.string(),
    revokeOtherSessions: v.boolean(),
  }),
  v.forward(
    v.partialCheck(
      [['newPassword'], ['confirmPassword']],
      (value) => value.newPassword === value.confirmPassword,
      'As senhas não coincidem.',
    ),
    ['confirmPassword'],
  ),
);

export type SignInInput = v.InferOutput<typeof signInSchema>;
export type SignUpInput = v.InferOutput<typeof signUpSchema>;
export type UpdateUserInput = v.InferOutput<typeof updateUserSchema>;
export type ChangePasswordInput = v.InferOutput<typeof changePasswordSchema>;
