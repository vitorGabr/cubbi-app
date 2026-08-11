import {
  appUpdatePayloadSchema,
  type PlatformUpdate,
} from '@/features/app-update/schemas/app-update.schema';
import { isNewerVersion } from '@/features/app-update/services/compare-versions';

export function resolvePlatformUpdate(
  rawPayload: unknown,
  os: string,
  currentVersion: string,
): PlatformUpdate | null {
  const parsed = appUpdatePayloadSchema.safeParse(rawPayload);

  if (!parsed.success) {
    return null;
  }

  const update =
    os === 'ios' ? parsed.data.ios : os === 'android' ? parsed.data.android : undefined;

  if (!update || !isNewerVersion(update.latestVersion, currentVersion)) {
    return null;
  }

  return update;
}
