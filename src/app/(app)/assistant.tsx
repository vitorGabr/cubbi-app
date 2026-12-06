import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform } from 'react-native';

import {
  BibiMessage,
  ErrorMessage,
  TypingMessage,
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
import { CommandBar } from '@/features/command/components/command-bar';
import { CommandInput } from '@/features/command/components/command-field';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { Screen } from '@/shared/components/ui/screen';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';

const PROCESSING_KEYS = {
  thinking: 'assistant:status.thinking',
  searching: 'assistant:status.searching',
  answering: 'assistant:status.answering',
  finished: 'assistant:status.answering',
} as const satisfies Record<AssistantStatus, string>;

const SCROLL_BOTTOM_THRESHOLD = 80;

type AssistantParams = {
  prompt?: string;
  nonce?: string;
};

export default function AssistantScreen() {
  const ownerId = useAuthSession().session?.user.id;
  const [conversation, setConversation] = useState(0);

  return (
    <AssistantConversation
      key={`${ownerId}:${conversation}`}
      onClear={() => setConversation((current) => current + 1)}
    />
  );
}

function AssistantConversation({ onClear }: { onClear: () => void }) {
  const { t } = useTranslation(['assistant']);
  const { prompt, nonce } = useLocalSearchParams<AssistantParams>();
  const chat = useAssistantChat();
  const suggestions = useAssistantSuggestions();
  const addMenu = useAddMenu();
  const keyboardVisible = useKeyboardVisible();
  const [text, setText] = useState('');
  const listRef = useRef<FlatList<AssistantUIMessage>>(null);
  const followMessages = useRef(true);
  const handledPrompt = useRef<string | null>(null);
  const processingLabel = t(PROCESSING_KEYS[chat.processing]);
  const pose = bibiPose({
    pending: chat.pending,
    processing: chat.processing,
    reaction: chat.reaction,
    typing: text.trim().length > 0,
    started: chat.messages.length > 0,
  });
  const liveMessageId = chat.showProcessing
    ? null
    : chat.messages.findLast((message) => message.role === 'assistant')?.id;

  function followLatest(): void {
    if (followMessages.current) listRef.current?.scrollToEnd({ animated: false });
  }

  function submit(value: string): void {
    if (!chat.send(value)) return;
    followMessages.current = true;
    listRef.current?.scrollToEnd({ animated: true });
    setText('');
  }

  const receivePrompt = useEffectEvent((value: string, key: string) => {
    if (handledPrompt.current === key) return;
    if (!chat.send(value.slice(0, ASSISTANT_MESSAGE_MAX_LENGTH))) return;
    handledPrompt.current = key;
    followMessages.current = true;
    router.setParams({ prompt: undefined, nonce: undefined });
  });

  useEffect(() => {
    if (prompt && !chat.pending) receivePrompt(prompt, `${nonce ?? ''}:${prompt}`);
  }, [prompt, nonce, chat.pending]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background">
      <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <AssistantHeader canClear={chat.messages.length > 0 || text.length > 0} onClear={onClear} />
        <FlatList
          className="flex-1"
          contentContainerClassName="gap-5.5 px-4 pb-4 pt-6"
          data={chat.messages}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          keyExtractor={(message) => message.id}
          ref={listRef}
          renderItem={({ item }) => (
            <AssistantMessageItem
              message={item}
              pose={item.id === liveMessageId ? pose : 'neutro'}
            />
          )}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            chat.showProcessing ? (
              <TypingMessage label={processingLabel} pose={pose} />
            ) : chat.failure ? (
              <ErrorMessage text={chat.failure} onRetry={chat.retry} />
            ) : undefined
          }
          ListHeaderComponent={
            <BibiMessage
              pose={chat.messages.length === 0 ? pose : 'neutro'}
              text={t('assistant:intro')}
            />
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
        <CommandBar keyboardVisible={keyboardVisible}>
          <AssistantSuggestions
            disabled={chat.pending}
            suggestions={suggestions}
            onSelect={submit}
          />
          <CommandInput
            multiline
            maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
            placeholder={t('assistant:placeholder')}
            submitDisabled={chat.pending}
            submitLabel={t('assistant:send')}
            value={text}
            onAdd={addMenu.open}
            onChangeText={setText}
            onSubmit={() => submit(text)}
            onVoice={() => router.push('/voice')}
          />
        </CommandBar>
      </Screen>
      {addMenu.sheets}
    </KeyboardAvoidingView>
  );
}
