import type { EmailSignInInput } from '@/features/auth/schemas/auth.schema';
import { authRequestError } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

export async function requestEmailSignIn(input: EmailSignInInput): Promise<void> {
  const result = await authClient.emailOtp.sendVerificationOtp({
    email: input.email,
    type: 'sign-in',
  });

  if (result.error) {
    throw authRequestError(result.error);
  }
}
