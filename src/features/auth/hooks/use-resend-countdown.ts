import { useEffect, useState } from 'react';

import { secondsUntilResend } from '@/features/auth/services/resend-countdown';

const TICK_MS = 1000;

export function useResendCountdown() {
  const [sentAt, setSentAt] = useState(Date.now);
  const [now, setNow] = useState(Date.now);
  const remainingSeconds = secondsUntilResend(sentAt, now);
  const isCounting = remainingSeconds > 0;

  useEffect(() => {
    if (!isCounting) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [isCounting]);

  function restart(): void {
    const startedAt = Date.now();
    setSentAt(startedAt);
    setNow(startedAt);
  }

  return { remainingSeconds, canResend: !isCounting, restart };
}
