import * as v from 'valibot';

const apiUrlMessage = 'EXPO_PUBLIC_API_URL deve ser uma URL válida.';

const optionalApiKey = v.optional(v.pipe(v.string(), v.minLength(1)));

const envSchema = v.object({
  apiUrl: v.pipe(v.string(apiUrlMessage), v.url(apiUrlMessage)),
  revenueCatAndroidApiKey: optionalApiKey,
  revenueCatEntitlementId: v.optional(v.pipe(v.string(), v.minLength(1)), 'pro'),
  revenueCatIosApiKey: optionalApiKey,
  revenueCatTestStoreApiKey: optionalApiKey,
});

export type AppEnv = v.InferOutput<typeof envSchema>;

export const env = v.parse(envSchema, {
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  revenueCatAndroidApiKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
  revenueCatEntitlementId: process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID,
  revenueCatIosApiKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
  revenueCatTestStoreApiKey: process.env.EXPO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY,
});
