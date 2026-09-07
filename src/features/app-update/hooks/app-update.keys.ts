export const appUpdateKeys = {
  all: ['app-update'] as const,
  version: () => [...appUpdateKeys.all, 'version'] as const,
};
