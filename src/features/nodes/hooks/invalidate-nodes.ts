import type { QueryClient } from '@tanstack/react-query';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';

/**
 * Invalida as listas afetadas por criar/mover/apagar um node. `parentIds`
 * aceita `null` para a raiz (lista de inventários) e ignora repetições, já que
 * mover dentro do mesmo pai devolve o mesmo id duas vezes.
 */
export function invalidateNodeLists(
  queryClient: QueryClient,
  parentIds: (string | null)[],
): Promise<void[]> {
  const unique = [...new Set(parentIds)];

  return Promise.all([
    ...unique.map((parentId) => queryClient.invalidateQueries({ queryKey: nodeListKey(parentId) })),
    // A Home observa a árvore inteira; qualquer troca em uma lista pode alterar seus resumos.
    queryClient.invalidateQueries({ queryKey: nodeKeys.trees() }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.searches() }),
  ]);
}
