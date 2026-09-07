import * as Sentry from '@sentry/react-native';

Sentry.init({
  dsn: 'https://e5a8ff28d7ff87388e57e2ace309fb0c@o1169578.ingest.us.sentry.io/4512045161775105',
  enabled: !__DEV__,
  sendDefaultPii: false,
});
