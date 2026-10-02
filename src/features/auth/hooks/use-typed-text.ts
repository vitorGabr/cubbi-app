import { useEffect, useState } from 'react';

const TYPING_START_DELAY = 700;
const TYPING_INTERVAL = 75;
const RESET_DELAY = 600;

export function useTypedText(text: string, active: boolean): { typed: string; done: boolean } {
  const [length, setLength] = useState(0);

  useEffect(() => {
    if (!active) {
      const reset = setTimeout(() => setLength(0), RESET_DELAY);
      return () => clearTimeout(reset);
    }
    const timers = Array.from({ length: text.length }, (_, index) =>
      setTimeout(() => setLength(index + 1), TYPING_START_DELAY + (index + 1) * TYPING_INTERVAL),
    );
    return () => timers.forEach(clearTimeout);
  }, [active, text]);

  return { typed: text.slice(0, length), done: text.length > 0 && length === text.length };
}
