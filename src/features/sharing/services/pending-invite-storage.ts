import * as SecureStore from 'expo-secure-store';

const PENDING_INVITE_KEY = 'onde-ta.pending-invite';
const NO_INVITE = '';

export function readPendingInvite(): string | undefined {
  try {
    const stored = SecureStore.getItem(PENDING_INVITE_KEY);
    return stored === null || stored === NO_INVITE ? undefined : stored;
  } catch {
    return undefined;
  }
}

export function writePendingInvite(code: string | undefined): void {
  try {
    SecureStore.setItem(PENDING_INVITE_KEY, code ?? NO_INVITE);
  } catch {}
}
