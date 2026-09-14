import { router } from 'expo-router';

import { EmptyState } from '@/shared/components/feedback/empty-state';
import { Screen } from '@/shared/components/ui/screen';

/** Aparece quando a tela abre sem o rascunho, por exemplo depois de o app recarregar. */
export function MissingPhotoSession() {
  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <EmptyState
        actionLabel="Voltar"
        description="Abra o item de novo para continuar com as fotos."
        icon3d="galeria-de-imagens"
        title="As fotos não estão mais abertas"
        onAction={() => router.back()}
      />
    </Screen>
  );
}
