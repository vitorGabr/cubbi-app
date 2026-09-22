import { useQuery, useQueryClient } from '@tanstack/react-query';

import { nodeDetailsQueryOptions } from '@/features/nodes/hooks/node.query-options';

export function useNodePathQuery(nodeId: string | null | undefined) {
  const queryClient = useQueryClient();
  const id = nodeId ?? '';

  return useQuery({
    ...nodeDetailsQueryOptions(id, queryClient),
    enabled: id.length > 0,
    select: (details) => details.path,
  });
}
