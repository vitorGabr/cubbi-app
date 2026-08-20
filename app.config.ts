import type { ExpoConfig } from 'expo/config';

const PROJECT_ID = '8bbad51b-65e6-4f3f-9212-019d0e81a167';
const VERSION = '1.1.0';

export default (): ExpoConfig => {
  return {
    // Nome fixo de propósito. Variar por perfil dependia de `EAS_BUILD_PROFILE`, que só existe
    // dentro do job de build: no `eas update` o nome resolvia diferente, o fingerprint mudava e o
    // update não chegava ao binário. Os três perfis usam o mesmo `package`, então o sufixo nunca
    // distinguiu nada no aparelho.
    name: 'Onde Tá',
    slug: 'onde-ta-app',
    version: VERSION,
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'ondetaapp',
    userInterfaceStyle: 'light',
    owner: 'vitor-org',
    runtimeVersion: { policy: 'fingerprint' },
    updates: {
      url: `https://u.expo.dev/${PROJECT_ID}`,
      fallbackToCacheTimeout: 0,
    },
    ios: {
      icon: './assets/images/icon.png',
    },
    android: {
      adaptiveIcon: {
        backgroundColor: '#12A594',
        foregroundImage: './assets/images/android-icon-foreground.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
      package: 'com.ondeta',
    },
    web: {
      output: 'static',
      bundler: 'metro',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-dev-client',
      'expo-router',
      [
        'expo-splash-screen',
        // O plugin desenha o logo centralizado num canvas de 288dp (padrão da splash do
        // Android 12+). A arte precisa caber no círculo de 192dp desse canvas, e o badge é um
        // quadrado arredondado: 150dp é o maior lado que ainda cabe sem risco de corte.
        {
          backgroundColor: '#12A594',
          image: './assets/images/splash-icon.png',
          imageWidth: 150,
        },
      ],
      'expo-secure-store',
      [
        'expo-image-picker',
        {
          photosPermission:
            'Permita que o Onde Tá acesse suas fotos para registrar onde seus itens estão.',
          cameraPermission: 'Permita que o Onde Tá use a câmera para fotografar seus itens.',
          microphonePermission: false,
        },
      ],
      [
        'expo-camera',
        {
          cameraPermission:
            'Permita que o Onde Tá use a câmera para fotografar onde seus itens estão.',
          recordAudioAndroid: false,
          barcodeScannerEnabled: false,
        },
      ],
      ['expo-navigation-bar', { hidden: true }],
      'expo-font',
      'expo-localization',
      'expo-image',
      '@react-native-community/datetimepicker',
      [
        'expo-notifications',
        {
          icon: './assets/images/android-icon-monochrome.png',
          color: '#12A594',
          defaultChannel: 'reminders',
        },
      ],
      // Envia sourcemaps do bundle para o PostHog no build nativo, senão o stack trace
      // dos erros capturados chega minificado.
      'posthog-react-native/expo',
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      router: {},
      eas: {
        projectId: PROJECT_ID,
      },
    },
  };
};
