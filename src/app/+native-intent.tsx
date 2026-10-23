import { hasAppAccess } from '@/features/auth/services/app-access';
import { emailSignInRoute } from '@/features/auth/services/email-sign-in-link';
import { inviteCodeFromLink, inviteRoute } from '@/features/sharing/services/invite-link';
import { savePendingInvite } from '@/features/sharing/services/pending-invite';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  rememberInviteUntilSignedIn(path);
  return emailSignInRoute(path) ?? inviteRoute(path) ?? path;
}

function rememberInviteUntilSignedIn(path: string): void {
  const code = inviteCodeFromLink(path);
  if (code && !hasAppAccess()) {
    savePendingInvite(code);
  }
}
