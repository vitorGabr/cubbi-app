import { router, useLocalSearchParams } from 'expo-router';

import { InviteComposer } from '@/features/sharing/components/invite-composer';
import { formSheetEdges } from '@/shared/lib/native-header';

export default function InviteShareScreen() {
  const { 'share-id': shareId } = useLocalSearchParams<{ 'share-id': string }>();

  return <InviteComposer edges={formSheetEdges} shareId={shareId} onClose={() => router.back()} />;
}
