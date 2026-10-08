import { Stack, useLocalSearchParams } from 'expo-router';

import { InvitePreviewScreen } from '@/features/sharing/components/invite-preview-screen';
import { inviteCodeFromInput } from '@/features/sharing/services/invite-link';

export default function InviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <InvitePreviewScreen code={inviteCodeFromInput(code) ?? code} />
    </>
  );
}
