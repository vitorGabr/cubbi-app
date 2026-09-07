import { EmptyState } from '@/shared/components/feedback/empty-state';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
};

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <EmptyState
      actionIcon="refresh"
      actionLabel={onRetry ? 'Tentar novamente' : undefined}
      description={getApiErrorMessage(error)}
      icon3d="caixa-aberta"
      title="Algo deu errado"
      onAction={onRetry}
    />
  );
}
