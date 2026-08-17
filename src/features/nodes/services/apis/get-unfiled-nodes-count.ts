import { apiClient } from '@/shared/services/api-client';

/**
 * Quantas raízes não guardam nada dentro — os itens que ficaram sem espaço.
 * Devolve o número direto: o `{ count }` do contrato não acrescenta nada a quem consome.
 */
export async function getUnfiledNodesCount(): Promise<number> {
  const response = await apiClient.get<{ count: number }>('/nodes/unfiled/count');
  return response.data.count;
}
