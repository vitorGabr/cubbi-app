import * as Application from 'expo-application';
import { useFeatureFlagWithPayload, usePostHog } from 'posthog-react-native';
import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus, Linking, Platform } from 'react-native';

import {
  APP_UPDATE_FLAG_KEY,
  type PlatformUpdate,
} from '@/features/app-update/schemas/app-update.schema';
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
  const posthog = usePostHog();
  const [flagValue, rawPayload] = useFeatureFlagWithPayload(APP_UPDATE_FLAG_KEY);

  const [dismissedVersion, setDismissedVersionState] = useState<string | null | undefined>(
    undefined,
  );

  useEffect(() => {
    void getDismissedVersion().then(setDismissedVersionState);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
      if (status === 'active') {
        posthog.reloadFeatureFlags();
      }
    });

    return () => subscription.remove();
  }, [posthog]);

  const currentVersion = Application.nativeApplicationVersion ?? '';
  const update = flagValue ? resolvePlatformUpdate(rawPayload, Platform.OS, currentVersion) : null;

  const wasDismissed = !!update && !update.required && dismissedVersion === update.latestVersion;
  const visibleUpdate = update && dismissedVersion !== undefined && !wasDismissed ? update : null;

  const shownVersion = visibleUpdate?.latestVersion;
  const shownRequired = visibleUpdate?.required;

  useEffect(() => {
    if (shownVersion) {
      posthog.capture('app_update_prompt_shown', {
        latest_version: shownVersion,
        required: shownRequired ?? false,
      });
    }
  }, [posthog, shownVersion, shownRequired]);

  function openStore(): void {
    if (!visibleUpdate) {
      return;
    }

    posthog.capture('app_update_prompt_accepted', {
      latest_version: visibleUpdate.latestVersion,
    });
    void Linking.openURL(visibleUpdate.storeUrl);
  }

  function dismiss(): void {
    if (!visibleUpdate || visibleUpdate.required) {
      return;
    }

    posthog.capture('app_update_prompt_dismissed', {
      latest_version: visibleUpdate.latestVersion,
    });
    setDismissedVersionState(visibleUpdate.latestVersion);
    void setDismissedVersion(visibleUpdate.latestVersion);
  }

  return { update: visibleUpdate, openStore, dismiss };
}
