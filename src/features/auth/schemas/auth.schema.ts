import { z } from 'zod';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Informe um e-mail válido.'));
const passwordSchema = z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.');

export const signInSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

// Sem confirmação de senha: o design v2 troca o segundo campo pelo botão de mostrar senha
// e pela régua de força.
export const signUpSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.'),
  email: emailSchema,
  password: passwordSchema,
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe sua senha atual.'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
    revokeOtherSessions: z.boolean(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não coincidem.',
  });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
