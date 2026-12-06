import type { ExpoConfig } from 'expo/config';

const PROJECT_ID = '8bbad51b-65e6-4f3f-9212-019d0e81a167';
const VERSION = '2.0.6';
const WEB_DOMAINS = ['www.cubbi.site', 'cubbi.site'];
const EMAIL_SIGN_IN_PATH = '/entrar';
const INVITE_PATH_PREFIX = '/c/';
const MICROPHONE_PERMISSION =
  'Permita que o cubbi use o microfone para você buscar e perguntar à Bibi por voz.';
const SPEECH_RECOGNITION_PERMISSION =
  'Permita que o cubbi transcreva o que você fala para buscar seus itens.';
const NATIVE_LOCALES = {
  'pt-BR': './src/shared/i18n/native/pt-BR.json',
  en: './src/shared/i18n/native/en.json',
  es: './src/shared/i18n/native/es.json',
};

export default (): ExpoConfig => {
  return {
    name: 'Cubbi',
    slug: 'onde-ta-app',
    version: VERSION,
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'ondetaapp',
    userInterfaceStyle: 'automatic',
    owner: 'vitor-org',
    locales: NATIVE_LOCALES,
    runtimeVersion: { policy: 'fingerprint' },
    updates: {
      url: `https://u.expo.dev/${PROJECT_ID}`,
      fallbackToCacheTimeout: 0,
    },
    ios: {
      usesAppleSignIn: true,
      associatedDomains: WEB_DOMAINS.map((domain) => `applinks:${domain}`),
      infoPlist: { CFBundleAllowMixedLocalizations: true, ITSAppUsesNonExemptEncryption: false },
      icon: {
        light: './assets/images/icon.png',
        dark: './assets/images/icon-dark.png',
        tinted: './assets/images/icon-tinted.png',
      },
      bundleIdentifier: 'com.ondeta',
    },
    android: {
      adaptiveIcon: {
        backgroundImage: './assets/images/android-icon-background.png',
        foregroundImage: './assets/images/android-icon-foreground.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
      package: 'com.ondeta',
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: WEB_DOMAINS.map((host) => ({ scheme: 'https', host, path: EMAIL_SIGN_IN_PATH })),
          category: ['BROWSABLE', 'DEFAULT'],
        },
        {
          action: 'VIEW',
          autoVerify: true,
          data: WEB_DOMAINS.map((host) => ({
            scheme: 'https',
            host,
            pathPrefix: INVITE_PATH_PREFIX,
          })),
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    plugins: [
      [
        'expo-build-properties',
        {
          android: {
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
          },
        },
      ],
      'expo-apple-authentication',
      'expo-dev-client',
      'expo-router',
      [
        'expo-splash-screen',

        {
          backgroundColor: '#0A4A44',
          image: './assets/images/splash-icon.png',
          imageWidth: 150,
        },
      ],
      'expo-secure-store',
      [
        'expo-image-picker',
        {
          photosPermission:
            'Permita que o cubbi acesse suas fotos para registrar onde seus itens estão.',
          cameraPermission: 'Permita que o cubbi use a câmera para fotografar seus itens.',
          microphonePermission: MICROPHONE_PERMISSION,
        },
      ],
      [
        'expo-camera',
        {
          cameraPermission:
            'Permita que o cubbi use a câmera para fotografar onde seus itens estão.',
          recordAudioAndroid: false,
          barcodeScannerEnabled: false,
        },
      ],
      [
        'expo-speech-recognition',
        {
          microphonePermission: MICROPHONE_PERMISSION,
          speechRecognitionPermission: SPEECH_RECOGNITION_PERMISSION,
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
          color: '#0A4A44',
          defaultChannel: 'reminders',
        },
      ],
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
