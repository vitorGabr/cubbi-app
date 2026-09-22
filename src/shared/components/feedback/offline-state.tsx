import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/components/feedback/empty-state';

export function OfflineState() {
  const { t } = useTranslation(['common']);

  return (
    <EmptyState
      description={t('common:offline.notCachedDescription')}
      icon="cloud-off"
      title={t('common:offline.notCachedTitle')}
    />
  );
}
