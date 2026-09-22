import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void): () => void {
  return onlineManager.subscribe(onChange);
}

function isOnline(): boolean {
  return onlineManager.isOnline();
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, isOnline, isOnline);
}
