import type {
  PersistedClient,
  PersistQueryClientOptions,
  Persister,
} from '@tanstack/react-query-persist-client';
import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';
import * as Updates from 'expo-updates';
import { AppState } from 'react-native';

import {
  cacheBuster,
  PERSISTED_CACHE_MAX_AGE_MS,
  shouldPersistQuery,
} from '@/shared/lib/query-persist-policy';

const FILE_NAME = 'query-cache.json';
const WRITE_DEBOUNCE_MS = 3_000;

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
    clearTimeout(timer);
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

  AppState.addEventListener('change', (status) => {
    if (status !== 'active') {
      flush();
    }
  });

  return {
    persistClient: (client) => {
      pending = client;
      clearTimeout(timer);
      timer = setTimeout(flush, WRITE_DEBOUNCE_MS);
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

export function queryPersistOptions(): Omit<PersistQueryClientOptions, 'queryClient'> {
  return {
    persister: createFilePersister(),
    maxAge: PERSISTED_CACHE_MAX_AGE_MS,
    buster: cacheBuster(Application.nativeApplicationVersion, Updates.updateId),
    dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
  };
}
