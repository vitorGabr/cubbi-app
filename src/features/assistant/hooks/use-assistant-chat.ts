import { useChat } from '@ai-sdk/react';
import { useEffect, useState } from 'react';

import { assistantChatTransport } from '@/features/assistant/services/apis/assistant-chat-transport';
import {
  hasContent,
  messageReferences,
  withoutLastTurn,
  withoutPartialAnswer,
} from '@/features/assistant/services/assistant-chat-messages';
import { ASSISTANT_MESSAGE_MAX_LENGTH } from '@/features/assistant/services/assistant-conversation';
import type {
  AssistantStatus,
  AssistantUIMessage,
  BibiReaction,
} from '@/features/assistant/types/assistant.types';
import { t } from '@/shared/i18n/translate';
import { ApiRequestError, getApiErrorMessage } from '@/shared/services/api-error';

const REACTION_DURATION_MS = 2_600;

export function useAssistantChat() {
  const [processing, setProcessing] = useState<AssistantStatus>('thinking');
  const [failure, setFailure] = useState<string | null>(null);
  const [found, setFound] = useState(false);
  const { messages, status, sendMessage, regenerate, setMessages } = useChat<AssistantUIMessage>({
    transport: assistantChatTransport,
    onData: (part) => {
      if (part.type === 'data-status') setProcessing(part.data);
    },
    onError: (error) => setFailure(failureMessage(error)),
    onFinish: ({ message, isAbort, isError, finishReason }) => {
      if (isAbort || isError) return;
      if (finishReason === 'stop') setFound(messageReferences(message).length > 0);
      else setFailure(failureMessage());
    },
  });
  const pending = status === 'submitted' || status === 'streaming';
  const visibleMessages = (failure ? withoutPartialAnswer(messages) : messages).filter(hasContent);
  const reaction: BibiReaction | null = failure ? 'surpresa' : found ? 'comemorando' : null;

  useEffect(() => {
    if (!found) return;
    const timer = setTimeout(() => setFound(false), REACTION_DURATION_MS);
    return () => clearTimeout(timer);
  }, [found]);

  function begin(): void {
    setProcessing('thinking');
    setFailure(null);
    setFound(false);
  }

  function send(text: string): boolean {
    const prompt = text.trim();
    if (pending || prompt.length === 0 || prompt.length > ASSISTANT_MESSAGE_MAX_LENGTH) {
      return false;
    }
    if (failure) setMessages(withoutLastTurn);
    begin();
    void sendMessage({ text: prompt });
    return true;
  }

  function retry(): void {
    if (pending) return;
    begin();
    void regenerate();
  }

  return {
    messages: visibleMessages,
    pending,
    processing,
    failure,
    reaction,
    showProcessing: pending && visibleMessages.at(-1)?.role !== 'assistant',
    send,
    retry,
  };
}

function failureMessage(error?: Error): string {
  return error instanceof ApiRequestError
    ? getApiErrorMessage(error)
    : t('errors:codes.assistant-unavailable');
}
