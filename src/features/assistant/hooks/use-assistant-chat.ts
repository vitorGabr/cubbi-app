import { useMutation } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';

import {
  conversationHistory,
  historyBefore,
} from '@/features/assistant/services/assistant-conversation';
import { sendAssistantMessage } from '@/features/assistant/services/apis/send-assistant-message';
import type {
  AssistantMessage,
  AssistantTurn,
  BibiReaction,
} from '@/features/assistant/types/assistant.types';
import { getApiErrorMessage } from '@/shared/services/api-error';

const REACTION_DURATION_MS = 2_600;

export function useAssistantChat() {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [reaction, setReaction] = useState<BibiReaction | null>(null);
  const conversation = useRef(0);
  const mutation = useMutation({ mutationFn: sendAssistantMessage });

  useEffect(() => {
    if (!reaction) {
      return;
    }
    const timer = setTimeout(() => setReaction(null), REACTION_DURATION_MS);
    return () => clearTimeout(timer);
  }, [reaction]);

  function ask(prompt: string, history: AssistantTurn[]): void {
    const current = conversation.current;
    setReaction(null);
    mutation.mutate(
      { message: prompt, history },
      {
        onSuccess: (reply) => {
          if (current !== conversation.current) {
            return;
          }
          setMessages((list) => [
            ...list,
            {
              id: randomUUID(),
              kind: 'assistant',
              text: reply.message,
              references: reply.references,
            },
          ]);
          setReaction(reply.references.length > 0 ? 'achou' : null);
        },
        onError: (error) => {
          if (current !== conversation.current) {
            return;
          }
          setMessages((list) => [
            ...list,
            { id: randomUUID(), kind: 'error', text: getApiErrorMessage(error), prompt },
          ]);
          setReaction('alerta');
        },
      },
    );
  }

  function send(text: string): boolean {
    const prompt = text.trim();
    if (prompt.length === 0 || mutation.isPending) {
      return false;
    }
    const history = conversationHistory(messages);
    setMessages((list) => [...list, { id: randomUUID(), kind: 'user', text: prompt }]);
    ask(prompt, history);
    return true;
  }

  function retry(errorId: string): void {
    const index = messages.findIndex((message) => message.id === errorId);
    const failed = messages[index];
    const question = messages[index - 1];
    if (mutation.isPending || failed?.kind !== 'error' || question?.kind !== 'user') {
      return;
    }
    setMessages((list) => list.filter((message) => message.id !== errorId));
    ask(failed.prompt, historyBefore(messages, question.id));
  }

  function clear(): void {
    conversation.current += 1;
    mutation.reset();
    setMessages([]);
    setReaction(null);
  }

  return {
    messages,
    reaction,
    pending: mutation.isPending,
    send,
    retry,
    clear,
  };
}
