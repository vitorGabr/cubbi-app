import { useState } from 'react';

import { haptics } from '@/shared/lib/haptics';

export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  function onRefresh(): void {
    haptics.tap();
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }

  return { refreshing, onRefresh };
}
