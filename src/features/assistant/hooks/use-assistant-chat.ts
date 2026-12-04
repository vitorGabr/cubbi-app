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
import { track } from '@/shared/analytics/analytics';
import { maybeRequestReview } from '@/features/review/services/request-review';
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
      if (finishReason === 'stop') {
        const foundSomething = messageReferences(message).length > 0;
        setFound(foundSomething);
        if (foundSomething) maybeRequestReview('bibi_found');
      } else setFailure(failureMessage());
    },
  });
  const pending = status === 'submitted' || status === 'streaming';
  const visibleMessages = (failure ? withoutPartialAnswer(messages) : messages).filter(hasContent);
  const reaction: BibiReaction | null = failure ? 'alerta' : found ? 'achou' : null;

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
    track('bibi_question_asked');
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
