import * as v from 'valibot';

const apiUrlMessage = 'EXPO_PUBLIC_API_URL deve ser uma URL válida.';

const optionalApiKey = v.optional(v.pipe(v.string(), v.minLength(1)));
const optionalUrl = v.optional(v.pipe(v.string(), v.url()));

const envSchema = v.object({
  apiUrl: v.pipe(v.string(apiUrlMessage), v.url(apiUrlMessage)),
  posthogHost: optionalUrl,
  posthogKey: optionalApiKey,
  revenueCatAndroidApiKey: optionalApiKey,
  revenueCatEntitlementId: v.optional(v.pipe(v.string(), v.minLength(1)), 'pro'),
  revenueCatIosApiKey: optionalApiKey,
  revenueCatTestStoreApiKey: optionalApiKey,
});

export type AppEnv = v.InferOutput<typeof envSchema>;

export const env = v.parse(envSchema, {
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  posthogHost: optionalEnv(process.env.EXPO_PUBLIC_POSTHOG_HOST),
  posthogKey: optionalEnv(process.env.EXPO_PUBLIC_POSTHOG_KEY),
  revenueCatAndroidApiKey: optionalEnv(process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY),
  revenueCatEntitlementId: optionalEnv(process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID),
  revenueCatIosApiKey: optionalEnv(process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY),
  revenueCatTestStoreApiKey: optionalEnv(process.env.EXPO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY),
});

function optionalEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
