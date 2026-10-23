import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BibiBubble,
  ErrorBubble,
  TypingBubble,
} from '@/features/assistant/components/assistant-bubbles';
import { AssistantComposer } from '@/features/assistant/components/assistant-composer';
import { AssistantHeader } from '@/features/assistant/components/assistant-header';
import { AssistantMessageItem } from '@/features/assistant/components/assistant-message-item';
import { AssistantSuggestions } from '@/features/assistant/components/assistant-suggestions';
import { useAssistantChat } from '@/features/assistant/hooks/use-assistant-chat';
import { useAssistantSuggestions } from '@/features/assistant/hooks/use-assistant-suggestions';
import { bibiPose } from '@/features/assistant/services/assistant-conversation';
import type {
  AssistantStatus,
  AssistantUIMessage,
} from '@/features/assistant/types/assistant.types';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { hasLiquidGlass } from '@/shared/components/ui/glass-surface';
import { Screen } from '@/shared/components/ui/screen';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';
import { cn } from '@/shared/lib/cn';

const PROCESSING_KEYS = {
  thinking: 'assistant:status.thinking',
  searching: 'assistant:status.searching',
  answering: 'assistant:status.answering',
  finished: 'assistant:status.answering',
} as const satisfies Record<AssistantStatus, string>;

const COMPOSER_GAP = 12;
const COMPOSER_KEYBOARD_GAP = 8;
const SCROLL_BOTTOM_THRESHOLD = 80;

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
  const chat = useAssistantChat();
  const suggestions = useAssistantSuggestions();
  const keyboardVisible = useKeyboardVisible();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [composerHeight, setComposerHeight] = useState(0);
  const listRef = useRef<FlatList<AssistantUIMessage>>(null);
  const followMessages = useRef(true);
  const processingLabel = t(PROCESSING_KEYS[chat.processing]);
  const pose = bibiPose({
    pending: chat.pending,
    processing: chat.processing,
    reaction: chat.reaction,
    typing: text.trim().length > 0,
    started: chat.messages.length > 0,
  });

  function followLatest(): void {
    if (followMessages.current) listRef.current?.scrollToEnd({ animated: false });
  }

  function submit(value: string): void {
    if (chat.send(value)) {
      followMessages.current = true;
      listRef.current?.scrollToEnd({ animated: true });
      setText('');
    }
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
          contentContainerClassName="gap-2.5 px-4 pt-4"
          contentContainerStyle={{ paddingBottom: composerHeight + COMPOSER_GAP }}
          contentInsetAdjustmentBehavior="automatic"
          data={chat.messages}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          keyExtractor={(message) => message.id}
          ref={listRef}
          renderItem={({ item }) => <AssistantMessageItem message={item} />}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            chat.showProcessing ? (
              <TypingBubble label={processingLabel} />
            ) : chat.failure ? (
              <ErrorBubble text={chat.failure} onRetry={chat.retry} />
            ) : undefined
          }
          ListHeaderComponent={<BibiBubble text={t('assistant:intro')} />}
          onContentSizeChange={followLatest}
          onLayout={followLatest}
          onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
            followMessages.current =
              contentSize.height - layoutMeasurement.height - contentOffset.y <
              SCROLL_BOTTOM_THRESHOLD;
          }}
          scrollEventThrottle={16}
          scrollIndicatorInsets={{ bottom: composerHeight }}
        />
        <View
          className={cn('absolute inset-x-0 bottom-0', !hasLiquidGlass && 'bg-background')}
          style={{
            paddingBottom: keyboardVisible
              ? COMPOSER_KEYBOARD_GAP
              : Math.max(insets.bottom, COMPOSER_GAP),
          }}
          onLayout={(event) => setComposerHeight(event.nativeEvent.layout.height)}>
          <AssistantSuggestions
            disabled={chat.pending}
            suggestions={suggestions}
            onSelect={submit}
          />
          <AssistantComposer
            disabled={chat.pending}
            value={text}
            onChangeText={setText}
            onSubmit={() => submit(text)}
          />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
