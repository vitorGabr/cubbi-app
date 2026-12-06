import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/components/feedback/empty-state';

type OfflineStateProps = {
  onRetry?: () => void;
};

export function OfflineState({ onRetry }: OfflineStateProps) {
  const { t } = useTranslation(['common']);

  return (
    <EmptyState
      actionLabel={onRetry ? t('common:retry') : undefined}
      actionVariant="secondary"
      description={t('common:offline.notCachedDescription')}
      illustration="sem-internet"
      title={t('common:offline.notCachedTitle')}
      onAction={onRetry}
    />
  );
}
