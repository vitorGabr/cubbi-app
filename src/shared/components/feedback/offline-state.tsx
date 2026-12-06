import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/components/feedback/empty-state';

type OfflineStateProps = {
  onRetry?: () => void;
};

export function OfflineState({ onRetry }: OfflineStateProps) {
  const { t } = useTranslation(['common']);

  return (
    <EmptyState
      description={t('common:offline.notCachedDescription')}
      illustration="sem-internet"
      secondaryAction={onRetry ? { label: t('common:retry'), onPress: onRetry } : undefined}
      title={t('common:offline.notCachedTitle')}
    />
  );
}
