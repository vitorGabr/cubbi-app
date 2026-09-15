import { useCallback, useRef } from 'react';

import type { SheetHandle } from '@/shared/components/ui/sheet';

export function useSheet() {
  const ref = useRef<SheetHandle>(null);
  const presented = useRef(false);
  const present = useCallback(() => {
    if (ref.current) {
      presented.current = true;
      ref.current.present();
    }
  }, []);
  const dismiss = useCallback(() => {
    if (!presented.current) return;
    presented.current = false;
    ref.current?.dismiss();
  }, []);
  const onDismiss = useCallback(() => {
    presented.current = false;
  }, []);
  return { ref, present, dismiss, onDismiss };
}
