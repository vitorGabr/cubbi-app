import type { Query } from '@tanstack/react-query';
import type {
  PersistedClient,
  PersistQueryClientOptions,
  Persister,
} from '@tanstack/react-query-persist-client';
import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';

const FILE_NAME = 'query-cache.json';
const CACHE_SCHEMA_VERSION = '1';
const WRITE_THROTTLE_MS = 1_000;
const PERSISTED_QUERY_ROOTS = new Set(['nodes', 'reminders', 'insights']);

export const PERSISTED_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60_000;

function cacheFile(): File {
  return new File(Paths.document, FILE_NAME);
}

function isPersistedClient(value: unknown): value is PersistedClient {
  return (
    typeof value === 'object' &&
    value !== null &&
    'timestamp' in value &&
    typeof value.timestamp === 'number' &&
    'buster' in value &&
    typeof value.buster === 'string' &&
    'clientState' in value &&
    typeof value.clientState === 'object'
  );
}

export function createFilePersister(): Persister {
  let pending: PersistedClient | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function flush(): void {
    timer = undefined;
    const snapshot = pending;
    pending = undefined;

    if (!snapshot) {
      return;
    }

    try {
      cacheFile().write(JSON.stringify(snapshot));
    } catch {}
  }

  return {
    persistClient: (client) => {
      pending = client;
      timer ??= setTimeout(flush, WRITE_THROTTLE_MS);
    },
    restoreClient: async () => {
      try {
        const file = cacheFile();

        if (!file.exists) {
          return undefined;
        }

        const parsed: unknown = JSON.parse(await file.text());

        return isPersistedClient(parsed) ? parsed : undefined;
      } catch {
        return undefined;
      }
    },
    removeClient: () => {
      pending = undefined;
      clearTimeout(timer);
      timer = undefined;

      try {
        const file = cacheFile();

        if (file.exists) {
          file.delete();
        }
      } catch {}
    },
  };
}

export function shouldPersistQuery(query: Pick<Query, 'queryKey' | 'state'>): boolean {
  const [root] = query.queryKey;

  return (
    query.state.status === 'success' && typeof root === 'string' && PERSISTED_QUERY_ROOTS.has(root)
  );
}

export function queryPersistOptions(): Omit<PersistQueryClientOptions, 'queryClient'> {
  return {
    persister: createFilePersister(),
    maxAge: PERSISTED_CACHE_MAX_AGE_MS,
    buster: `${CACHE_SCHEMA_VERSION}:${Application.nativeApplicationVersion ?? 'dev'}`,
    dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
  };
}
