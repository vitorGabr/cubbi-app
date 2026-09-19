export const RESEND_COOLDOWN_SECONDS = 60;

export function secondsUntilResend(sentAt: number, now: number): number {
  const elapsedSeconds = Math.floor((now - sentAt) / 1000);
  return Math.max(0, RESEND_COOLDOWN_SECONDS - elapsedSeconds);
}

export function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}
