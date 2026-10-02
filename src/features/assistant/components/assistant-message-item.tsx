import { View } from 'react-native';

import {
  BibiBubble,
  ErrorBubble,
  UserBubble,
} from '@/features/assistant/components/assistant-bubbles';
import { AssistantReferenceCard } from '@/features/assistant/components/assistant-reference-card';
import { primaryReferences } from '@/features/assistant/services/assistant-conversation';
import type { AssistantMessage } from '@/features/assistant/types/assistant.types';

type AssistantMessageItemProps = {
  message: AssistantMessage;
  pending: boolean;
  onRetry: (errorId: string) => void;
};

export function AssistantMessageItem({ message, pending, onRetry }: AssistantMessageItemProps) {
  if (message.kind === 'user') {
    return <UserBubble text={message.text} />;
  }
  if (message.kind === 'error') {
    return (
      <ErrorBubble disabled={pending} text={message.text} onRetry={() => onRetry(message.id)} />
    );
  }
  const references = primaryReferences(message.references);

  return (
    <View className="gap-2.5">
      <BibiBubble text={message.text} />
      {references.map((reference) => (
        <AssistantReferenceCard key={reference.id} reference={reference} />
      ))}
    </View>
  );
}
