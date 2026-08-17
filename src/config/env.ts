import { z } from 'zod';

const envSchema = z.object({
  apiUrl: z.url('EXPO_PUBLIC_API_URL deve ser uma URL válida.'),
  revenueCatAndroidApiKey: z.string().min(1).optional(),
  revenueCatEntitlementId: z.string().min(1).default('pro'),
  revenueCatIosApiKey: z.string().min(1).optional(),
  revenueCatTestStoreApiKey: z.string().min(1).optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export const env = envSchema.parse({
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  revenueCatAndroidApiKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
  revenueCatEntitlementId: process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID,
  revenueCatIosApiKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
  revenueCatTestStoreApiKey: process.env.EXPO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY,
});
