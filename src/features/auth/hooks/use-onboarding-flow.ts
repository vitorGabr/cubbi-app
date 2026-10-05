import { useEffect, useState } from 'react';

const AUTOPLAY_INTERVAL = 5000;

export function useOnboardingFlow(total: number) {
  const [step, setStep] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const isLast = step === total - 1;

  useEffect(() => {
    if (!autoplay || isLast) {
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), AUTOPLAY_INTERVAL);
    return () => clearTimeout(timer);
  }, [autoplay, isLast, step]);

  function advance(): void {
    setAutoplay(false);
    setStep((current) => Math.min(current + 1, total - 1));
  }

  function goBack(): void {
    setAutoplay(false);
    setStep((current) => Math.max(current - 1, 0));
  }

  return { step, isLast, advance, goBack };
}
