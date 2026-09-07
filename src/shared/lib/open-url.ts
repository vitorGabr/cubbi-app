import { Alert, Linking } from 'react-native';

/** Abre um link externo e avisa o usuário se o sistema recusar (sem app para o esquema, offline). */
export async function openUrl(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Não foi possível abrir o link', 'Verifique sua conexão e tente novamente.');
  }
}
