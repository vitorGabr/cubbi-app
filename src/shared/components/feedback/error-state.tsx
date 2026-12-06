import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/components/feedback/empty-state';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
};

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const { t } = useTranslation(['ui', 'common']);

  return (
    <EmptyState
      actionIcon="refresh"
      actionLabel={onRetry ? t('common:retry') : undefined}
      actionVariant="secondary"
      bibi="surpresa"
      description={getApiErrorMessage(error)}
      title={t('ui:errorState.title')}
      onAction={onRetry}
    />
  );
}
