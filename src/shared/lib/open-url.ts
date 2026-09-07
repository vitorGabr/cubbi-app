import { Alert, Linking } from 'react-native';

export async function openUrl(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Não foi possível abrir o link', 'Verifique sua conexão e tente novamente.');
  }
}
