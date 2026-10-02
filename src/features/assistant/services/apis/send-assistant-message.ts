import type { AssistantReply, AssistantRequest } from '@/features/assistant/types/assistant.types';
import { apiClient } from '@/shared/services/api-client';

const ASSISTANT_TIMEOUT_MS = 60_000;

export async function sendAssistantMessage(request: AssistantRequest): Promise<AssistantReply> {
  const response = await apiClient.post<AssistantReply>('/assistant/messages', request, {
    timeout: ASSISTANT_TIMEOUT_MS,
  });
  return response.data;
}
