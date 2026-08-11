import { useState } from 'react';

export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  function onRefresh(): void {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }

  return { refreshing, onRefresh };
}
