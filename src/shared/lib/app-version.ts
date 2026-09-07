import * as Application from 'expo-application';

/** "2.0.0" no aparelho; vazio no web, onde não há binário. */
export function appVersionLabel(): string {
  const version = Application.nativeApplicationVersion;
  return version ? `Versão ${version}` : '';
}
