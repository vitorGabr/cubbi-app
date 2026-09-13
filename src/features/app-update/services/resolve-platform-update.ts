import * as v from 'valibot';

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
  const parsed = v.safeParse(appUpdatePayloadSchema, rawPayload);

  if (!parsed.success) {
    return null;
  }

  const update =
    os === 'ios' ? parsed.output.ios : os === 'android' ? parsed.output.android : undefined;

  if (!update || !isNewerVersion(update.latestVersion, currentVersion)) {
    return null;
  }

  return update;
}
