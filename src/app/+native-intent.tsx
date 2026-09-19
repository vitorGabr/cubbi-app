import { emailSignInRoute } from '@/features/auth/services/email-sign-in-link';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return emailSignInRoute(path) ?? path;
}
