import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/components/feedback/empty-state';
import { Screen } from '@/shared/components/ui/screen';

/** Aparece quando a tela abre sem o rascunho, por exemplo depois de o app recarregar. */
export function MissingPhotoSession() {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <EmptyState
        actionLabel={t('common:back')}
        description={t('nodes:photos.missingDescription')}
        icon3d="galeria-de-imagens"
        title={t('nodes:photos.missingTitle')}
        onAction={() => router.back()}
      />
    </Screen>
  );
}
