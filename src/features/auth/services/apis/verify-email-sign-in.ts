import type { EmailSignInVerificationInput } from '@/features/auth/schemas/auth.schema';
import { authRequestError } from '@/features/auth/services/apis/auth-error';
import { authClient } from '@/features/auth/services/auth-client';

export async function verifyEmailSignIn(input: EmailSignInVerificationInput): Promise<void> {
  const result = await authClient.signIn.emailOtp({
    email: input.email,
    otp: input.code,
  });

  if (result.error) {
    throw authRequestError(result.error);
  }
}
