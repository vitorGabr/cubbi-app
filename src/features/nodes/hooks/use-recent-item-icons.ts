import { useMemo } from 'react';

import { useRecentNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { type ItemIconName, itemIconOf } from '@/features/nodes/services/item-icon';

const RECENT_LIMIT = 30;
const RECENT_ICONS_MAX = 4;

export function useRecentItemIcons(): ItemIconName[] {
  const recentQuery = useRecentNodesQuery(RECENT_LIMIT);
  return useMemo(() => {
    const icons: ItemIconName[] = [];
    for (const node of recentQuery.data ?? []) {
      if (isEnvironment(node)) continue;
      const icon = itemIconOf(node);
      if (!icons.includes(icon)) icons.push(icon);
      if (icons.length >= RECENT_ICONS_MAX) break;
    }
    return icons;
  }, [recentQuery.data]);
}
