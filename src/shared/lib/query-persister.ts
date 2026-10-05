import type {
  PersistedClient,
  PersistQueryClientOptions,
  Persister,
} from '@tanstack/react-query-persist-client';
import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';

import {
  cacheBuster,
  PERSISTED_CACHE_MAX_AGE_MS,
  shouldPersistQuery,
} from '@/shared/lib/query-persist-policy';

const FILE_NAME = 'query-cache.json';
const STAGING_FILE_NAME = `${FILE_NAME}.tmp`;
const WRITE_THROTTLE_MS = 3_000;

function cacheFile(): File {
  return new File(Paths.document, FILE_NAME);
}

function stagingFile(): File {
  return new File(Paths.document, STAGING_FILE_NAME);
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

function writeAtomically(snapshot: PersistedClient): void {
  const staging = stagingFile();

  staging.write(JSON.stringify(snapshot));
  staging.moveSync(cacheFile(), { overwrite: true });
}

async function readPersistedClient(file: File): Promise<PersistedClient | undefined> {
  try {
    if (!file.exists) {
      return undefined;
    }

    const parsed: unknown = JSON.parse(await file.text());

    return isPersistedClient(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function deleteIfExists(file: File): void {
  try {
    if (file.exists) {
      file.delete();
    }
  } catch {}
}

type FilePersister = Persister & { flush: () => void };

function createFilePersister(): FilePersister {
  let pending: PersistedClient | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancelScheduledWrite(): void {
    clearTimeout(timer);
    timer = undefined;
  }

  function flush(): void {
    cancelScheduledWrite();
    const snapshot = pending;
    pending = undefined;

    if (!snapshot) {
      return;
    }

    try {
      writeAtomically(snapshot);
    } catch {}
  }

  return {
    flush,
    persistClient: (client) => {
      pending = client;
      timer ??= setTimeout(flush, WRITE_THROTTLE_MS);
    },
    restoreClient: async () =>
      (await readPersistedClient(cacheFile())) ?? (await readPersistedClient(stagingFile())),
    removeClient: () => {
      pending = undefined;
      cancelScheduledWrite();
      deleteIfExists(cacheFile());
      deleteIfExists(stagingFile());
    },
  };
}

export const queryPersister = createFilePersister();

export function queryPersistOptions(): Omit<PersistQueryClientOptions, 'queryClient'> {
  return {
    persister: queryPersister,
    maxAge: PERSISTED_CACHE_MAX_AGE_MS,
    buster: cacheBuster(Application.nativeApplicationVersion),
    dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
  };
}
