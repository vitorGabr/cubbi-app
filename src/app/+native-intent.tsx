import { emailSignInRoute } from '@/features/auth/services/email-sign-in-link';
import { inviteRoute } from '@/features/sharing/services/invite-link';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return emailSignInRoute(path) ?? inviteRoute(path) ?? path;
}
