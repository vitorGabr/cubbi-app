import * as v from 'valibot';

const platformUpdateSchema = v.object({
  latestVersion: v.pipe(v.string(), v.trim(), v.minLength(1)),
  required: v.optional(v.boolean(), false),
  title: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1)), 'Nova versão disponível'),
  message: v.optional(
    v.pipe(v.string(), v.trim(), v.minLength(1)),
    'Atualize o Onde Tá para continuar com tudo funcionando redondo.',
  ),
  storeUrl: v.pipe(v.string(), v.url()),
});

export const appUpdatePayloadSchema = v.object({
  ios: v.optional(platformUpdateSchema),
  android: v.optional(platformUpdateSchema),
});

export type PlatformUpdate = v.InferOutput<typeof platformUpdateSchema>;
export type AppUpdatePayload = v.InferOutput<typeof appUpdatePayloadSchema>;
