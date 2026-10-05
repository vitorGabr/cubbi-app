import { DefaultChatTransport } from 'ai';
import { fetch as expoFetch } from 'expo/fetch';

import {
  createAssistantChatFetch,
  type AssistantFetch,
} from '@/features/assistant/services/apis/assistant-chat-fetch';
import { requestMessages } from '@/features/assistant/services/assistant-chat-messages';
import type { AssistantUIMessage } from '@/features/assistant/types/assistant.types';
import { env } from '@/shared/config/env';
import { getLocale } from '@/shared/i18n/locale-preference';
import { getDeviceTimezone } from '@/shared/lib/device-timezone';

export const assistantChatTransport = new DefaultChatTransport<AssistantUIMessage>({
  api: `${env.apiUrl.replace(/\/$/, '')}/assistant/chat`,
  fetch: createAssistantChatFetch(expoFetch as unknown as AssistantFetch) as typeof fetch,
  headers: () => ({ 'Accept-Language': getLocale(), 'X-Timezone': getDeviceTimezone() }),
  prepareSendMessagesRequest: ({ messages }) => ({ body: { messages: requestMessages(messages) } }),
});
