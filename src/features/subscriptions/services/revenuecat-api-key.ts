type RevenueCatKeys = {
  revenueCatIosApiKey?: string;
  revenueCatAndroidApiKey?: string;
  revenueCatTestStoreApiKey?: string;
};

export function resolveRevenueCatApiKey(
  platform: string,
  development: boolean,
  keys: RevenueCatKeys,
): string | undefined {
  if (platform !== 'ios' && platform !== 'android') return undefined;
  const key = platform === 'ios' ? keys.revenueCatIosApiKey : keys.revenueCatAndroidApiKey;
  if (key?.startsWith(platform === 'ios' ? 'appl_' : 'goog_')) return key;
  return development && keys.revenueCatTestStoreApiKey?.startsWith('test_')
    ? keys.revenueCatTestStoreApiKey
    : undefined;
}
