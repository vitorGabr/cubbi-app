import type { QueryClient } from '@tanstack/react-query';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';

/**
 * Invalida as listas afetadas por criar/mover/apagar um node. `parentIds`
 * aceita `null` para o topo da árvore e ignora repetições, já que mover dentro
 * do mesmo pai devolve o mesmo id duas vezes.
 */
export function invalidateNodeLists(
  queryClient: QueryClient,
  parentIds: (string | null)[],
): Promise<void[]> {
  const unique = [...new Set(parentIds)];

  return Promise.all([
    ...unique.map((parentId) => queryClient.invalidateQueries({ queryKey: nodeListKey(parentId) })),
    queryClient.invalidateQueries({ queryKey: nodeKeys.searches() }),
    // Criar, mover ou apagar reordena o "Guardado recentemente" e muda quantos itens estão sem espaço.
    queryClient.invalidateQueries({ queryKey: nodeKeys.recents() }),
    queryClient.invalidateQueries({ queryKey: nodeKeys.unfiledCount() }),
  ]);
}

/**
 * Derruba os payloads agregados da tela de detalhe. Renomear ou mover muda o
 * caminho dos descendentes também, então não dá para mirar só no node editado —
 * e as chaves de `bundle` ficam espalhadas sob cada `detail`, sem prefixo comum.
 */
export function invalidateNodeBundles(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => query.queryKey.at(-1) === 'bundle',
  });
}
