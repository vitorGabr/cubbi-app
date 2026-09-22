import { EmptyState } from '@/shared/components/feedback/empty-state';
import { getApiErrorMessage } from '@/shared/services/api-error';
import { useTranslation } from 'react-i18next';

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
      description={getApiErrorMessage(error)}
      icon3d="caixa-aberta"
      title={t('ui:errorState.title')}
      onAction={onRetry}
    />
  );
}
