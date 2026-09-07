import { describe, expect, it } from 'bun:test';

import {
  changePasswordSchema,
  signInSchema,
  signUpSchema,
  updateUserSchema,
} from '@/features/auth/schemas/auth.schema';

describe('auth schemas', () => {
  it('normaliza o e-mail antes do login', () => {
    const result = signInSchema.parse({ email: '  USER@EXAMPLE.COM ', password: '12345678' });
    expect(result.email).toBe('user@example.com');
  });

  it('exige nome, e-mail válido e senha de pelo menos 8 caracteres no cadastro', () => {
    expect(
      signUpSchema.safeParse({ name: 'M', email: 'marina@example.com', password: '12345678' })
        .success,
    ).toBeFalse();
    expect(
      signUpSchema.safeParse({ name: 'Marina Souza', email: 'marina', password: '12345678' })
        .success,
    ).toBeFalse();
    expect(
      signUpSchema.safeParse({
        name: 'Marina Souza',
        email: 'marina@example.com',
        password: '1234567',
      }).success,
    ).toBeFalse();
    expect(
      signUpSchema.safeParse({
        name: 'Marina Souza',
        email: 'marina@example.com',
        password: '12345678',
      }).success,
    ).toBeTrue();
  });

  it('remove espaços do nome ao editar o usuário', () => {
    expect(updateUserSchema.parse({ name: '  Marina Souza  ' })).toEqual({
      name: 'Marina Souza',
    });
  });

  it('exige a senha atual e a confirmação da nova senha', () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: '',
        newPassword: 'nova-senha-123',
        confirmPassword: 'nova-senha-123',
        revokeOtherSessions: true,
      }).success,
    ).toBeFalse();

    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'senha-atual-123',
        newPassword: 'nova-senha-123',
        confirmPassword: 'outra-senha-123',
        revokeOtherSessions: true,
      }).success,
    ).toBeFalse();
  });
});
