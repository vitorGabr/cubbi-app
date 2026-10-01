import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';

import {
  emailSignInSchema,
  emailSignInVerificationSchema,
  updateUserSchema,
} from '@/features/auth/schemas/auth.schema';

const email = 'marina@example.com';

function accepts(code: string): boolean {
  return v.safeParse(emailSignInVerificationSchema, { email, code }).success;
}

describe('auth schemas', () => {
  it('normaliza o e-mail antes de pedir o link de acesso', () => {
    const result = v.parse(emailSignInSchema, { email: '  USER@EXAMPLE.COM ' });
    expect(result.email).toBe('user@example.com');
  });

  it('recusa e-mail inválido', () => {
    expect(v.safeParse(emailSignInSchema, { email: 'marina' }).success).toBeFalse();
  });

  it('aceita apenas códigos com seis dígitos', () => {
    expect(accepts('482913')).toBeTrue();
    expect(accepts('48291')).toBeFalse();
    expect(accepts('48291a')).toBeFalse();
  });

  it('exige um nome com pelo menos dois caracteres', () => {
    expect(v.safeParse(updateUserSchema, { name: ' M ' }).success).toBeFalse();
    expect(v.parse(updateUserSchema, { name: '  Marina ' }).name).toBe('Marina');
  });
});
