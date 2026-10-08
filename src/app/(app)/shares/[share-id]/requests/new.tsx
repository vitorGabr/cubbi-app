import {
  type NativeStackNavigationOptions,
  router,
  Stack,
  useLocalSearchParams,
} from 'expo-router';

import { RequestAskForm } from '@/features/sharing/components/request-ask-form';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetOptions: NativeStackNavigationOptions = supportsNestedFormSheet
  ? {
      presentation: 'formSheet',
      headerShown: false,
      sheetAllowedDetents: [0.5],
      sheetCornerRadius: 28,
      sheetGrabberVisible: true,
    }
  : { presentation: 'modal', headerShown: false };

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function NewShareRequestScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();

  return (
    <>
      <Stack.Screen options={sheetOptions} />
      <RequestAskForm
        edges={[...sheetEdges]}
        shareId={shareId}
        onClose={() => router.back()}
        onCreated={(request) => {
          router.back();
          router.push(`/shares/${shareId}/requests/${request.id}`);
        }}
      />
    </>
  );
}
