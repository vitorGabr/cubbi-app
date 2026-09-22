import type { QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { trailOf } from '@/features/nodes/services/location-trail';
import { collectCachedNodes } from '@/features/nodes/services/offline-search';
import type { NodeDetails, NodePathItem } from '@/features/nodes/types/node.types';

export function cachedNodePath(
  queryClient: QueryClient,
  nodeId: string,
): NodePathItem[] | undefined {
  const details = queryClient.getQueryData<NodeDetails>(nodeKeys.bundle(nodeId));

  if (details) {
    return details.path;
  }

  const node = collectCachedNodes(queryClient).nodes.find((entry) => entry.id === nodeId);

  return node ? trailOf(node) : undefined;
}
