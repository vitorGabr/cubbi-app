import { describe, expect, it } from 'bun:test';

import { signInSchema, signUpSchema } from '@/features/auth/schemas/auth.schema';

describe('auth schemas', () => {
  it('normaliza o e-mail antes do login', () => {
    const result = signInSchema.parse({ email: '  USER@EXAMPLE.COM ', password: '12345678' });
    expect(result.email).toBe('user@example.com');
  });

  it('exige confirmação de senha igual no cadastro', () => {
    const result = signUpSchema.safeParse({
      name: 'Marina Souza',
      email: 'marina@example.com',
      password: '12345678',
      confirmPassword: '87654321',
    });

    expect(result.success).toBeFalse();
  });
});
