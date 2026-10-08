import { router, useLocalSearchParams } from 'expo-router';

import { RequestAskForm } from '@/features/sharing/components/request-ask-form';
import { formSheetEdges } from '@/shared/lib/native-header';

export default function NewShareRequestScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();

  return (
    <RequestAskForm
      edges={formSheetEdges}
      shareId={shareId}
      onClose={() => router.back()}
      onCreated={(request) => {
        router.back();
        router.push(`/shares/${shareId}/requests/${request.id}`);
      }}
    />
  );
}
