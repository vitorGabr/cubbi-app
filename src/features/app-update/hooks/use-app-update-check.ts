import { appVersionQueryOptions } from '@/features/app-update/hooks/app-update.query-options';
import type { PlatformUpdate } from '@/features/app-update/schemas/app-update.schema';
import { useQuery } from '@tanstack/react-query';
import * as Application from 'expo-application';
import { useState } from 'react';
import { Linking, Platform } from 'react-native';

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
  const versionQuery = useQuery(appVersionQueryOptions());
  const [dismissedVersion, setDismissedVersionState] = useState(getDismissedVersion);

  const currentVersion = Application.nativeApplicationVersion ?? '';
  const update = resolvePlatformUpdate(versionQuery.data, Platform.OS, currentVersion);
  const wasDismissed = !!update && !update.required && dismissedVersion === update.latestVersion;
  const visibleUpdate = update && !wasDismissed ? update : null;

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
    setDismissedVersion(visibleUpdate.latestVersion);
  }

  return { update: visibleUpdate, openStore, dismiss };
}
