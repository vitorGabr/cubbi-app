import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';

import { haptics } from '@/shared/lib/haptics';

const COPIED_FEEDBACK_MS = 2_000;

export function useCopyText() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  async function copy(text: string): Promise<void> {
    await Clipboard.setStringAsync(text);
    haptics.success();
    setCopied(true);
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
  }

  return { copied, copy };
}
