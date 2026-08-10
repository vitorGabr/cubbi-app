import { z } from 'zod';

const envSchema = z.object({
  apiUrl: z.url('EXPO_PUBLIC_API_URL deve ser uma URL válida.'),
});

export type AppEnv = z.infer<typeof envSchema>;

export const env = envSchema.parse({
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
});
