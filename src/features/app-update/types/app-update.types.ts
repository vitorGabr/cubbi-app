export type AppVersionPlatform = {
  latestVersion: string;
  storeUrl: string;
  required?: boolean;
  title?: string;
  message?: string;
};

export type AppVersionResponse = {
  android?: AppVersionPlatform;
  ios?: AppVersionPlatform;
};
