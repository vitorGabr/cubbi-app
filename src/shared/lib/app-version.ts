import * as Application from 'expo-application';

export function appVersionLabel(): string {
  const version = Application.nativeApplicationVersion;
  return version ? `Versão ${version}` : '';
}
