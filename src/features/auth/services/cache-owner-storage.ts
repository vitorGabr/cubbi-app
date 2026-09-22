import * as SecureStore from 'expo-secure-store';

const CACHE_OWNER_KEY = 'onde-ta.query-cache-owner';
const SIGNED_OUT = '';

export function readCacheOwner(): string | null | undefined {
  try {
    const stored = SecureStore.getItem(CACHE_OWNER_KEY);

    if (stored === null) {
      return undefined;
    }

    return stored === SIGNED_OUT ? null : stored;
  } catch {
    return undefined;
  }
}

export function writeCacheOwner(userId: string | null): void {
  try {
    SecureStore.setItem(CACHE_OWNER_KEY, userId ?? SIGNED_OUT);
  } catch {}
}
