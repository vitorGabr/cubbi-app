import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssistantComposer } from '@/features/assistant/components/assistant-composer';
import { BibiBubble, TypingBubble } from '@/features/assistant/components/assistant-bubbles';
import { AssistantHeader } from '@/features/assistant/components/assistant-header';
import { AssistantMessageItem } from '@/features/assistant/components/assistant-message-item';
import { AssistantSuggestions } from '@/features/assistant/components/assistant-suggestions';
import { useAssistantChat } from '@/features/assistant/hooks/use-assistant-chat';
import {
  useAssistantSuggestions,
  useSearchingLabel,
} from '@/features/assistant/hooks/use-assistant-prompts';
import { bibiPose } from '@/features/assistant/services/assistant-conversation';
import type { AssistantMessage, BibiPose } from '@/features/assistant/types/assistant.types';
import { Screen } from '@/shared/components/ui/screen';
import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';

const STATUS_KEYS = {
  oi: 'assistant:status.online',
  neutro: 'assistant:status.online',
  piscando: 'assistant:status.online',
  ouvindo: 'assistant:status.listening',
  procurando: 'assistant:status.searching',
  achou: 'assistant:status.found',
  alerta: 'assistant:status.error',
} as const satisfies Record<BibiPose, string>;

const COMPOSER_GAP = 12;
const COMPOSER_KEYBOARD_GAP = 8;

export default function AssistantScreen() {
  const { t } = useTranslation(['assistant']);
  const chat = useAssistantChat();
  const [text, setText] = useState('');
  const suggestions = useAssistantSuggestions();
  const searchingLabel = useSearchingLabel(chat.pending);
  const keyboardVisible = useKeyboardVisible();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<AssistantMessage>>(null);
  const pose = bibiPose({
    pending: chat.pending,
    reaction: chat.reaction,
    typing: text.trim().length > 0,
    started: chat.messages.length > 0,
  });

  function submit(value: string): void {
    if (chat.send(value)) {
      setText('');
    }
  }

  function clear(): void {
    chat.clear();
    setText('');
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <AssistantHeader
        canClear={chat.messages.length > 0 || text.length > 0}
        pose={pose}
        status={t(STATUS_KEYS[pose])}
        onClear={clear}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1">
        <FlatList
          contentContainerClassName="gap-2.5 px-4 pb-3 pt-4"
          data={chat.messages}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          keyExtractor={(message) => message.id}
          ref={listRef}
          renderItem={({ item }) => (
            <AssistantMessageItem message={item} pending={chat.pending} onRetry={chat.retry} />
          )}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={chat.pending ? <TypingBubble label={searchingLabel} /> : null}
          ListHeaderComponent={<BibiBubble text={t('assistant:intro')} />}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        />
        <AssistantSuggestions disabled={chat.pending} suggestions={suggestions} onSelect={submit} />
        <View
          style={{
            paddingBottom: keyboardVisible
              ? COMPOSER_KEYBOARD_GAP
              : Math.max(insets.bottom, COMPOSER_GAP),
          }}>
          <AssistantComposer
            disabled={chat.pending}
            value={text}
            onChangeText={setText}
            onSubmit={() => submit(text)}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
