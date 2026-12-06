import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';

import {
  BibiBubble,
  BibiLabel,
  ErrorBubble,
  TypingBubble,
} from '@/features/assistant/components/assistant-bubbles';
import { AssistantHeader } from '@/features/assistant/components/assistant-header';
import { AssistantMessageItem } from '@/features/assistant/components/assistant-message-item';
import { AssistantSuggestions } from '@/features/assistant/components/assistant-suggestions';
import { useAssistantChat } from '@/features/assistant/hooks/use-assistant-chat';
import { useAssistantSuggestions } from '@/features/assistant/hooks/use-assistant-suggestions';
import {
  ASSISTANT_MESSAGE_MAX_LENGTH,
  bibiPose,
} from '@/features/assistant/services/assistant-conversation';
import type {
  AssistantStatus,
  AssistantUIMessage,
} from '@/features/assistant/types/assistant.types';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { CommandDock } from '@/features/command/components/command-dock';
import { CommandInput } from '@/features/command/components/command-field';
import { useAddFlow } from '@/features/command/hooks/use-add-flow';
import { Screen } from '@/shared/components/ui/screen';

const PROCESSING_KEYS = {
  thinking: 'assistant:status.thinking',
  searching: 'assistant:status.searching',
  answering: 'assistant:status.answering',
  finished: 'assistant:status.answering',
} as const satisfies Record<AssistantStatus, string>;

const SCROLL_BOTTOM_THRESHOLD = 80;

export default function AssistantScreen() {
  const ownerId = useAuthSession().session?.user.id;
  const params = useLocalSearchParams<{ prompt?: string; at?: string }>();
  const [conversation, setConversation] = useState(0);
  const [answeredPromptId, setAnsweredPromptId] = useState<string>();
  const promptText = params.prompt?.trim() ?? '';
  const promptId = `${params.at ?? ''}:${promptText}`;
  const pendingPrompt =
    promptText && promptId !== answeredPromptId ? { id: promptId, text: promptText } : undefined;

  return (
    <AssistantConversation
      key={`${ownerId}:${conversation}`}
      pendingPrompt={pendingPrompt}
      onClear={() => setConversation((current) => current + 1)}
      onPromptSent={setAnsweredPromptId}
    />
  );
}

type PendingPrompt = {
  id: string;
  text: string;
};

type AssistantConversationProps = {
  pendingPrompt?: PendingPrompt;
  onClear: () => void;
  onPromptSent: (id: string) => void;
};

function AssistantConversation({
  pendingPrompt,
  onClear,
  onPromptSent,
}: AssistantConversationProps) {
  const { t } = useTranslation(['assistant']);
  const chat = useAssistantChat();
  const suggestions = useAssistantSuggestions();
  const addFlow = useAddFlow();
  const [text, setText] = useState('');
  const listRef = useRef<FlatList<AssistantUIMessage>>(null);
  const followMessages = useRef(true);
  const sentPromptId = useRef<string>(undefined);
  const processingLabel = t(PROCESSING_KEYS[chat.processing]);
  const pose = bibiPose({
    pending: chat.pending,
    processing: chat.processing,
    reaction: chat.reaction,
    typing: text.trim().length > 0,
    started: chat.messages.length > 0,
  });

  useEffect(() => {
    if (!pendingPrompt || sentPromptId.current === pendingPrompt.id) return;
    if (submit(pendingPrompt.text)) {
      sentPromptId.current = pendingPrompt.id;
      onPromptSent(pendingPrompt.id);
    }
  });

  function followLatest(): void {
    if (followMessages.current) listRef.current?.scrollToEnd({ animated: false });
  }

  function submit(value: string): boolean {
    if (!chat.send(value)) return false;
    followMessages.current = true;
    listRef.current?.scrollToEnd({ animated: true });
    setText('');
    return true;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background">
      <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <AssistantHeader
          canClear={chat.messages.length > 0 || text.length > 0}
          pose={pose}
          onClear={onClear}
        />
        <FlatList
          contentContainerClassName="gap-5.5 px-4 pb-4 pt-6"
          data={chat.messages}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          keyExtractor={(message) => message.id}
          ref={listRef}
          renderItem={({ item }) => <AssistantMessageItem message={item} />}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            chat.showProcessing ? (
              <TypingBubble label={processingLabel} pose={pose} />
            ) : chat.failure ? (
              <ErrorBubble text={chat.failure} onRetry={chat.retry} />
            ) : undefined
          }
          ListHeaderComponent={
            <View className="gap-3">
              <BibiLabel pose="oi" />
              <BibiBubble text={t('assistant:intro')} />
            </View>
          }
          onContentSizeChange={followLatest}
          onLayout={followLatest}
          onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
            followMessages.current =
              contentSize.height - layoutMeasurement.height - contentOffset.y <
              SCROLL_BOTTOM_THRESHOLD;
          }}
          scrollEventThrottle={16}
        />
        <CommandDock>
          <AssistantSuggestions
            disabled={chat.pending}
            suggestions={suggestions}
            onSelect={submit}
          />
          <CommandInput
            disabled={chat.pending}
            maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
            placeholder={t('assistant:placeholder')}
            submitLabel={t('assistant:send')}
            value={text}
            onAdd={addFlow.open}
            onChangeText={setText}
            onSubmit={() => submit(text)}
            onVoice={() => router.push('/voice')}
          />
        </CommandDock>
        {addFlow.sheets}
      </Screen>
    </KeyboardAvoidingView>
  );
}
