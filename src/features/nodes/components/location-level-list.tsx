import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { LoadingState } from '@/shared/components/feedback/loading-state';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

type LocationLevelListProps = {
  query: UseQueryResult;
  children: ReactNode;
};

export function LocationLevelList({ query, children }: LocationLevelListProps) {
  const { t } = useTranslation(['nodes', 'common']);

  if (isFirstLoad(query)) {
    return <LoadingState label={t('nodes:location.loading')} />;
  }

  if (isWaitingForNetwork(query)) {
    return (
      <Text className="px-1 py-1 font-sans text-footnote text-muted-foreground">
        {t('common:offline.notCachedDescription')}
      </Text>
    );
  }

  return <View className="gap-1">{children}</View>;
}
