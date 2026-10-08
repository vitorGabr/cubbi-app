import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import {
  useReplyShareRequestMutation,
  useResolveShareRequestMutation,
} from '@/features/sharing/hooks/use-share-request-mutations';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useRequestReplyForm(shareId: string, request: ShareRequest) {
  const { t } = useTranslation('requests');
  const [text, setText] = useState('');
  const replyMutation = useReplyShareRequestMutation(shareId, request.id);
  const resolveMutation = useResolveShareRequestMutation(shareId, request.id);

  function showError(error: unknown): void {
    Alert.alert(t('request.failed'), getApiErrorMessage(error));
  }

  function reply(): void {
    const body = text.trim();

    if (body === '') {
      return;
    }

    replyMutation.mutate(body, {
      onSuccess: () => setText(''),
      onError: showError,
    });
  }

  function resolve(): void {
    resolveMutation.mutate(request.suggestion ? undefined : null, { onError: showError });
  }

  return {
    text,
    setText,
    reply,
    resolve,
    replying: replyMutation.isPending,
    resolving: resolveMutation.isPending,
  };
}
