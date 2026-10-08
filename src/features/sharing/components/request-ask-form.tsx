import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';

import { useCreateShareRequestMutation } from '@/features/sharing/hooks/use-share-request-mutations';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Screen } from '@/shared/components/ui/screen';
import { getApiErrorMessage } from '@/shared/services/api-error';

const QUESTION_MAX_LENGTH = 200;

type RequestAskFormProps = {
  shareId: string;
  edges: ('top' | 'bottom' | 'left' | 'right')[];
  onClose: () => void;
  onCreated: (request: ShareRequest) => void;
};

export function RequestAskForm({ shareId, edges, onClose, onCreated }: RequestAskFormProps) {
  const { t } = useTranslation(['requests', 'common']);
  const [question, setQuestion] = useState('');
  const mutation = useCreateShareRequestMutation(shareId);
  const trimmed = question.trim();

  function submit(): void {
    if (trimmed !== '' && !mutation.isPending) {
      mutation.mutate(trimmed, { onSuccess: onCreated });
    }
  }

  return (
    <Screen edges={edges}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1">
        <View className="flex-row items-center justify-between pb-3 pt-5">
          <Text className="min-w-0 flex-1 font-sans-extrabold text-xl text-foreground">
            {t('requests:ask.title')}
          </Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onClose}>
            <Text className="font-sans-semibold text-subhead text-primary">
              {t('common:cancel')}
            </Text>
          </Pressable>
        </View>

        <View className="flex-1 gap-3 pt-1">
          <Input
            autoFocus
            label={t('requests:ask.label')}
            maxLength={QUESTION_MAX_LENGTH}
            placeholder={t('requests:ask.placeholder')}
            returnKeyType="send"
            value={question}
            onChangeText={setQuestion}
            onSubmitEditing={submit}
          />
          <FormError message={mutation.error ? getApiErrorMessage(mutation.error) : undefined} />
        </View>

        <View className="pb-2 pt-2">
          <Button
            disabled={trimmed === ''}
            label={t('requests:ask.submit')}
            pending={mutation.isPending}
            onPress={submit}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
