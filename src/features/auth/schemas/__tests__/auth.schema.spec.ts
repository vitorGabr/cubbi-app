import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';

import {
  changePasswordSchema,
  signInSchema,
  signUpSchema,
  updateUserSchema,
} from '@/features/auth/schemas/auth.schema';

describe('auth schemas', () => {
  it('normaliza o e-mail antes do login', () => {
    const result = v.parse(signInSchema, { email: '  USER@EXAMPLE.COM ', password: '12345678' });
    expect(result.email).toBe('user@example.com');
  });

  it('exige nome, e-mail válido e senha de pelo menos 6 caracteres no cadastro', () => {
    expect(
      v.safeParse(signUpSchema, {
        name: 'M',
        email: 'marina@example.com',
        password: '12345678',
      }).success,
    ).toBeFalse();
    expect(
      v.safeParse(signUpSchema, {
        name: 'Marina Souza',
        email: 'marina',
        password: '12345678',
      }).success,
    ).toBeFalse();
    expect(
      v.safeParse(signUpSchema, {
        name: 'Marina Souza',
        email: 'marina@example.com',
        password: '12345',
      }).success,
    ).toBeFalse();
    expect(
      v.safeParse(signUpSchema, {
        name: 'Marina Souza',
        email: 'marina@example.com',
        password: '12345678',
      }).success,
    ).toBeTrue();
  });

  it('remove espaços do nome ao editar o usuário', () => {
    expect(v.parse(updateUserSchema, { name: '  Marina Souza  ' })).toEqual({
      name: 'Marina Souza',
    });
  });

  it('exige a senha atual e a confirmação da nova senha', () => {
    expect(
      v.safeParse(changePasswordSchema, {
        currentPassword: '',
        newPassword: 'nova-senha-123',
        confirmPassword: 'nova-senha-123',
        revokeOtherSessions: true,
      }).success,
    ).toBeFalse();

    expect(
      v.safeParse(changePasswordSchema, {
        currentPassword: 'senha-atual-123',
        newPassword: 'nova-senha-123',
        confirmPassword: 'outra-senha-123',
        revokeOtherSessions: true,
      }).success,
    ).toBeFalse();
  });

  it('aponta o erro de confirmação no campo confirmPassword', () => {
    const result = v.safeParse(changePasswordSchema, {
      currentPassword: 'senha-atual-123',
      newPassword: 'nova-senha-123',
      confirmPassword: 'outra-senha-123',
      revokeOtherSessions: false,
    });

    expect(result.success).toBeFalse();
    const paths = (result.issues ?? []).map((issue) =>
      issue.path?.map((item) => item.key).join('.'),
    );
    expect(paths).toContain('confirmPassword');
  });
});
