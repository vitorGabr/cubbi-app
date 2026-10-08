import { type NativeStackNavigationOptions, Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';
import { useStackScreenOptions } from '@/shared/hooks/use-stack-screen-options';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

// `properties` e `locations` têm um Stack interno; no Android o formSheet não renderiza stacks
// aninhados e abre vazio, então lá essas rotas usam modal.
const stackSheetOptions: NativeStackNavigationOptions = supportsNestedFormSheet
  ? {
      presentation: 'formSheet',
      headerShown: false,
      sheetAllowedDetents: [0.88],
      sheetCornerRadius: 28,
      sheetGrabberVisible: true,
    }
  : { presentation: 'modal', headerShown: false };

const screenSheetOptions: NativeStackNavigationOptions = supportsNestedFormSheet
  ? {
      presentation: 'formSheet',
      headerShown: false,
      sheetAllowedDetents: [0.92],
      sheetCornerRadius: 28,
      sheetGrabberVisible: true,
    }
  : { presentation: 'modal', headerShown: false };

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function AppLayout() {
  const { session } = useAuthSession();
  const screenOptions = useStackScreenOptions();
  useRegisterPushDevice(session?.user.id);

  // Modais em tela cheia são apresentados fora do UINavigationController: ou mantêm o header
  // desenhado na própria tela, ou têm um Stack interno com header nativo (ex.: `nodes/create`).
  return (
    <Stack initialRouteName="(tabs)" screenOptions={screenOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="nodes/create"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen
        name="nodes/[node-id]/saved"
        options={{ gestureEnabled: false, headerShown: false }}
      />
      <Stack.Screen name="properties" options={stackSheetOptions} />
      <Stack.Screen name="shares/[share-id]/invite" options={screenSheetOptions} />
      <Stack.Screen name="shares/[share-id]/requests/new" options={screenSheetOptions} />
      <Stack.Screen name="nodes/[node-id]/lend" options={screenSheetOptions} />
      <Stack.Screen name="nodes/[node-id]/share-location" options={screenSheetOptions} />
      <Stack.Screen name="invites/[code]" options={{ headerShown: false }} />
      <Stack.Screen name="locations" options={stackSheetOptions} />
      <Stack.Screen
        name="subscription"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen
        name="photos/camera"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen
        name="photos/manage"
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen
        name="photo-catalog"
        options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }}
      />
    </Stack>
  );
}
