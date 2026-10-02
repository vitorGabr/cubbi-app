import type {
  AssistantMessage,
  AssistantReference,
  AssistantTurn,
  BibiPose,
  BibiReaction,
} from '@/features/assistant/types/assistant.types';

export const ASSISTANT_MESSAGE_MAX_LENGTH = 1_000;
export const ASSISTANT_HISTORY_LIMIT = 10;
export const ASSISTANT_TURN_MAX_LENGTH = 4_000;

export function conversationHistory(messages: readonly AssistantMessage[]): AssistantTurn[] {
  return messages
    .flatMap((message, index) => {
      if (message.kind === 'error' || messages[index + 1]?.kind === 'error') {
        return [];
      }
      const content = message.text.trim().slice(0, ASSISTANT_TURN_MAX_LENGTH);
      if (content.length === 0) {
        return [];
      }
      const turn: AssistantTurn = {
        role: message.kind === 'user' ? 'user' : 'assistant',
        content,
      };
      return [turn];
    })
    .slice(-ASSISTANT_HISTORY_LIMIT);
}

export function historyBefore(
  messages: readonly AssistantMessage[],
  messageId: string,
): AssistantTurn[] {
  const index = messages.findIndex((message) => message.id === messageId);
  return conversationHistory(index === -1 ? messages : messages.slice(0, index));
}

export function primaryReferences(references: readonly AssistantReference[]): AssistantReference[] {
  const ancestorIds = new Set(
    references.flatMap((reference) => reference.path.slice(0, -1).map((step) => step.id)),
  );
  return references.filter((reference) => !ancestorIds.has(reference.id));
}

export function referenceLocation(reference: AssistantReference): string[] {
  return reference.path.slice(0, -1).map((step) => step.title);
}

export function isEnvironmentReference(reference: AssistantReference): boolean {
  return reference.path.length <= 1;
}

export function bibiPose({
  pending,
  reaction,
  typing,
  started,
}: {
  pending: boolean;
  reaction: BibiReaction | null;
  typing: boolean;
  started: boolean;
}): BibiPose {
  if (pending) {
    return 'procurando';
  }
  if (reaction) {
    return reaction;
  }
  if (typing) {
    return 'ouvindo';
  }
  return started ? 'neutro' : 'oi';
}

export function searchingPlaces(environmentTitles: readonly string[]): string[] {
  return [...new Set(environmentTitles.map((title) => title.trim()).filter(Boolean))];
}
