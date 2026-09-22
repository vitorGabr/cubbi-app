import * as v from 'valibot';

import { t } from '@/shared/i18n/translate';

const platformUpdateSchema = v.object({
  latestVersion: v.pipe(v.string(), v.trim(), v.minLength(1)),
  required: v.optional(v.boolean(), false),
  title: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1)), () =>
    t('settings:appUpdate.defaultTitle'),
  ),
  message: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1)), () =>
    t('settings:appUpdate.defaultMessage'),
  ),
  storeUrl: v.pipe(v.string(), v.url()),
});

export const appUpdatePayloadSchema = v.object({
  ios: v.optional(platformUpdateSchema),
  android: v.optional(platformUpdateSchema),
});

export type PlatformUpdate = v.InferOutput<typeof platformUpdateSchema>;
