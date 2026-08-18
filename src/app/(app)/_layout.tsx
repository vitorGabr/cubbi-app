import { Stack } from 'expo-router';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useRegisterPushDevice } from '@/features/reminders/hooks/use-register-push-device';
import { colors } from '@/shared/design/theme';

export default function AppLayout() {
  const { status } = useAuthSession();
  // Único ponto que já está logado e monta uma vez só por sessão.
  useRegisterPushDevice(status === 'authenticated');

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/*
        Sheet nativo do próprio stack, não um portal acima do navigator: é o que
        faz o menu aparecer sobre a tela nativa, ao contrário da tentativa com
        @gorhom/bottom-sheet. `fitToContents` mede a altura pelo conteúdo.
      */}
      <Stack.Screen
        name="nodes/[node-id]/actions"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          // Arrastar o sheet além do detent estica o container, não o conteúdo:
          // sem isto o excedente aparece com o cinza padrão do navigator.
          contentStyle: { backgroundColor: colors.card },
        }}
      />
      <Stack.Screen
        name="nodes/[node-id]/reminder"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
          contentStyle: { backgroundColor: colors.card },
        }}
      />
    </Stack>
  );
}
