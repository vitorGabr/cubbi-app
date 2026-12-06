import { View } from 'react-native';

import { BibiMessage, UserBubble } from '@/features/assistant/components/assistant-bubbles';
import { AssistantReferenceCard } from '@/features/assistant/components/assistant-reference-card';
import {
  messageReferences,
  messageText,
} from '@/features/assistant/services/assistant-chat-messages';
import { primaryReferences } from '@/features/assistant/services/assistant-conversation';
import type { AssistantUIMessage, BibiPose } from '@/features/assistant/types/assistant.types';

type AssistantMessageItemProps = {
  message: AssistantUIMessage;
  pose: BibiPose;
};

export function AssistantMessageItem({ message, pose }: AssistantMessageItemProps) {
  const text = messageText(message);

  if (message.role === 'user') {
    return <UserBubble text={text} />;
  }
  const references = primaryReferences(messageReferences(message));

  return (
    <View className="gap-3">
      {text.length > 0 ? <BibiMessage pose={pose} text={text} /> : null}
      {references.map((reference) => (
        <AssistantReferenceCard key={reference.id} reference={reference} />
      ))}
    </View>
  );
}
