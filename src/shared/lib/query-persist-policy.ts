import type { Query } from '@tanstack/react-query';

const CACHE_SCHEMA_VERSION = '1';
const PERSISTED_QUERY_ROOTS = new Set(['nodes', 'reminders', 'insights']);

export const PERSISTED_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60_000;

export function isDeviceSearchResult(data: unknown): boolean {
  return typeof data === 'object' && data !== null && 'source' in data && data.source === 'device';
}

export function cacheBuster(nativeVersion: string | null, updateId: string | null): string {
  return [CACHE_SCHEMA_VERSION, nativeVersion ?? 'dev', updateId ?? 'embedded'].join(':');
}

export function shouldPersistQuery(query: Pick<Query, 'queryKey' | 'state'>): boolean {
  const [root] = query.queryKey;

  return (
    query.state.status === 'success' &&
    typeof root === 'string' &&
    PERSISTED_QUERY_ROOTS.has(root) &&
    !isDeviceSearchResult(query.state.data)
  );
}
