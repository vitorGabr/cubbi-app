import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { recordNodeVisit } from '@/features/nodes/services/apis';

/**
 * Marca uma abertura do node assim que a tela monta. Voltar e entrar de novo conta outra vez —
 * é o comportamento esperado de um ranking de "onde eu mais busco".
 *
 * Falhar aqui não pode atrapalhar a leitura do node, então o erro morre no `mutate` mesmo.
 */
export function useRecordNodeVisit(nodeId: string): void {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: recordNodeVisit,
    // A ordem do ranking acabou de mudar; a Home fica montada em segundo plano e recarrega sozinha.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: nodeKeys.mostVisited() }),
  });

  useEffect(() => {
    if (nodeId.length === 0) {
      return;
    }

    mutate(nodeId);
  }, [mutate, nodeId]);
}
