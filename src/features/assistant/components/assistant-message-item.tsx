import { View } from 'react-native';

import {
  BibiBubble,
  BibiLabel,
  UserBubble,
} from '@/features/assistant/components/assistant-bubbles';
import { AssistantReferenceCard } from '@/features/assistant/components/assistant-reference-card';
import {
  messageReferences,
  messageText,
} from '@/features/assistant/services/assistant-chat-messages';
import { primaryReferences } from '@/features/assistant/services/assistant-conversation';
import type { AssistantUIMessage } from '@/features/assistant/types/assistant.types';

type AssistantMessageItemProps = {
  message: AssistantUIMessage;
};

export function AssistantMessageItem({ message }: AssistantMessageItemProps) {
  const text = messageText(message);

  if (message.role === 'user') {
    return <UserBubble text={text} />;
  }
  const references = primaryReferences(messageReferences(message));

  return (
    <View className="gap-3">
      <BibiLabel />
      {text.length > 0 ? <BibiBubble text={text} /> : null}
      {references.map((reference) => (
        <AssistantReferenceCard key={reference.id} reference={reference} />
      ))}
    </View>
  );
}
