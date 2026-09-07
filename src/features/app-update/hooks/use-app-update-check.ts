import * as Application from 'expo-application';

import { useQuery } from '@tanstack/react-query';

import { useEffect, useState } from 'react';

import { Linking, Platform } from 'react-native';

import type { PlatformUpdate } from '@/features/app-update/schemas/app-update.schema';

import { appVersionQueryOptions } from '@/features/app-update/hooks/app-update.query-options';

import {
  getDismissedVersion,
  setDismissedVersion,
} from '@/features/app-update/services/dismissed-version-storage';

import { resolvePlatformUpdate } from '@/features/app-update/services/resolve-platform-update';

type AppUpdateCheck = {
  update: PlatformUpdate | null;

  openStore: () => void;

  dismiss: () => void;
};

export function useAppUpdateCheck(): AppUpdateCheck {
  const versionQuery = useQuery(appVersionQueryOptions(Platform.OS));

  const [dismissedVersion, setDismissedVersionState] = useState<string | null | undefined>(
    undefined,
  );

  useEffect(() => {
    void getDismissedVersion().then(setDismissedVersionState);
  }, []);

  const currentVersion = Application.nativeApplicationVersion ?? '';

  // Uma falha na consulta não pode bloquear o app com uma exigência antiga do cache.

  const update = versionQuery.isError
    ? null
    : resolvePlatformUpdate(versionQuery.data, Platform.OS, currentVersion);

  const wasDismissed = !!update && !update.required && dismissedVersion === update.latestVersion;

  const visibleUpdate = update && dismissedVersion !== undefined && !wasDismissed ? update : null;

  function openStore(): void {
    if (!visibleUpdate) {
      return;
    }

    void Linking.openURL(visibleUpdate.storeUrl);
  }

  function dismiss(): void {
    if (!visibleUpdate || visibleUpdate.required) {
      return;
    }

    setDismissedVersionState(visibleUpdate.latestVersion);

    void setDismissedVersion(visibleUpdate.latestVersion);
  }

  return { update: visibleUpdate, openStore, dismiss };
}
