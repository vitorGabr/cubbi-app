import type { NodeIconSuggestion, SuggestNodeIconInput } from '@/features/nodes/types/node.types';
import { apiClient } from '@/shared/services/api-client';

export async function suggestNodeIcon(input: SuggestNodeIconInput): Promise<NodeIconSuggestion> {
  const response = await apiClient.post<NodeIconSuggestion>('/nodes/icon-suggestions', input);
  return response.data;
}
