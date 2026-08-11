import { z } from 'zod';

export const APP_UPDATE_FLAG_KEY = 'app-update';

const platformUpdateSchema = z.object({
  latestVersion: z.string().trim().min(1),
  required: z.boolean().default(false),
  title: z.string().trim().min(1).default('Nova versão disponível'),
  message: z
    .string()
    .trim()
    .min(1)
    .default('Atualize o Onde Tá para continuar com tudo funcionando redondo.'),
  storeUrl: z.url(),
});

export const appUpdatePayloadSchema = z.object({
  ios: platformUpdateSchema.optional(),
  android: platformUpdateSchema.optional(),
});

export type PlatformUpdate = z.infer<typeof platformUpdateSchema>;
export type AppUpdatePayload = z.infer<typeof appUpdatePayloadSchema>;
