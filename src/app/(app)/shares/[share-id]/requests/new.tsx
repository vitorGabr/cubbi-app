import { router, useLocalSearchParams } from 'expo-router';

import { RequestAskForm } from '@/features/sharing/components/request-ask-form';
import { supportsNestedFormSheet } from '@/shared/lib/native-header';

const sheetEdges = supportsNestedFormSheet
  ? (['left', 'right', 'bottom'] as const)
  : (['top', 'left', 'right', 'bottom'] as const);

export default function NewShareRequestScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();

  return (
    <RequestAskForm
      edges={[...sheetEdges]}
      shareId={shareId}
      onClose={() => router.back()}
      onCreated={(request) => {
        router.back();
        router.push(`/shares/${shareId}/requests/${request.id}`);
      }}
    />
  );
}
