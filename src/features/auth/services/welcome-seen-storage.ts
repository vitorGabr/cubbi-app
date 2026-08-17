import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const WELCOME_SEEN_KEY = 'onde-ta.welcome-seen';

// Leitura síncrona: a tela de apresentação precisa decidir se redireciona já no
// primeiro render. Resolver isso em `useEffect` pintava um frame azul vazio a
// cada logout, antes do `replace` para o login.
export function hasSeenWelcome(): boolean {
  try {
    const value =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(WELCOME_SEEN_KEY)
        : SecureStore.getItem(WELCOME_SEEN_KEY);

    return value === 'true';
  } catch {
    return false;
  }
}

export function markWelcomeAsSeen(): void {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(WELCOME_SEEN_KEY, 'true');
      return;
    }

    SecureStore.setItem(WELCOME_SEEN_KEY, 'true');
  } catch {}
}
