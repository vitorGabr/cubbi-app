import { useQuery, useQueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { nodeDetailsQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { cachedNodePath } from '@/features/nodes/services/cached-node-path';

export function useNodePathQuery(nodeId: string | null | undefined) {
  const queryClient = useQueryClient();
  const id = nodeId ?? '';

  return useQuery({
    queryKey: nodeKeys.path(id),
    queryFn: async () =>
      cachedNodePath(queryClient, id) ??
      (await queryClient.query(nodeDetailsQueryOptions(id, queryClient))).path,
    enabled: id.length > 0,
  });
}
