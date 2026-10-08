import {
  type NativeStackNavigationOptions,
  router,
  Stack,
  useLocalSearchParams,
} from 'expo-router';

import { InviteComposer } from '@/features/sharing/components/invite-composer';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetOptions: NativeStackNavigationOptions = supportsNestedFormSheet
  ? {
      presentation: 'formSheet',
      headerShown: false,
      sheetAllowedDetents: [0.92],
      sheetCornerRadius: 28,
      sheetGrabberVisible: true,
    }
  : { presentation: 'modal', headerShown: false };

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function InviteShareScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();

  return (
    <>
      <Stack.Screen options={sheetOptions} />
      <InviteComposer edges={[...sheetEdges]} shareId={shareId} onClose={() => router.back()} />
    </>
  );
}
