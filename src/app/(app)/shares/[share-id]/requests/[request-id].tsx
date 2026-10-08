import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { ShareDetailGate } from '@/features/sharing/components/share-detail-gate';
import { RequestReplyBar } from '@/features/sharing/components/request-reply-bar';
import { RequestThread } from '@/features/sharing/components/request-thread';
import {
  shareRequestKeys,
  shareRequestQueryOptions,
} from '@/features/sharing/hooks/share-request.query-options';
import { shareQueryOptions } from '@/features/sharing/hooks/share.query-options';
import { useRequestReplyForm } from '@/features/sharing/hooks/use-request-reply-form';
import { formatRequestAge } from '@/features/sharing/services/relative-time';
import { parentIdOf } from '@/features/sharing/services/location-label';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import type { Share } from '@/features/sharing/types/share.types';
import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { openLocationPicker } from '@/features/nodes/services/open-location-picker';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

export default function ShareRequestScreen() {
  const {
    'share-id': shareId,
    'request-id': requestId,
    reply,
  } = useLocalSearchParams<{ 'share-id': string; 'request-id': string; reply?: string }>();
  const shareQuery = useQuery(shareQueryOptions(shareId));

  return (
    <ShareDetailGate query={shareQuery}>
      {(share) => (
        <ShareRequestLoader focusReply={reply === '1'} requestId={requestId} share={share} />
      )}
    </ShareDetailGate>
  );
}

type ShareRequestLoaderProps = {
  share: Share;
  requestId: string;
  focusReply: boolean;
};

function ShareRequestLoader({ share, requestId, focusReply }: ShareRequestLoaderProps) {
  const requestQuery = useQuery(shareRequestQueryOptions(share.id, requestId));
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: shareRequestKeys.requests(share.id) });
    }, [queryClient, share.id]),
  );

  if (isWaitingForNetwork(requestQuery)) {
    return (
      <Screen>
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(requestQuery)) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (requestQuery.isError || !requestQuery.data) {
    return (
      <Screen>
        <ErrorState error={requestQuery.error} onRetry={() => void requestQuery.refetch()} />
      </Screen>
    );
  }

  return <ShareRequestView focusReply={focusReply} request={requestQuery.data} share={share} />;
}

type ShareRequestViewProps = {
  share: Share;
  request: ShareRequest;
  focusReply: boolean;
};

function ShareRequestView({ share, request, focusReply }: ShareRequestViewProps) {
  const { t } = useTranslation('requests');
  const { session } = useAuthSession();
  const form = useRequestReplyForm(share.id, request);
  const { suggestion } = request;
  const open = request.status === 'open';

  const subtitle = open
    ? t('request.openedBy', {
        name: firstNameOf(request.askedBy.name),
        time: formatRequestAge(request.createdAt),
      })
    : t('request.foundBy', {
        name: firstNameOf((request.resolvedBy ?? request.askedBy).name),
        time: formatRequestAge(request.resolvedAt ?? request.createdAt),
      });

  function updateLocation(): void {
    if (suggestion) {
      openLocationPicker({ nodeId: suggestion.id, currentId: parentIdOf(suggestion.path) });
    }
  }

  return (
    <Screen background="inset" contentClassName="px-0" edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1">
        <ScrollView
          contentContainerClassName="grow gap-5 px-5 pb-6"
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader subtitle={subtitle} title={t('request.title')} />
          <RequestThread
            request={request}
            shareNodeId={share.nodeId}
            viewerId={session?.user.id}
            onUpdateLocation={updateLocation}
          />
        </ScrollView>
        {open ? (
          <RequestReplyBar
            autoFocus={focusReply}
            replying={form.replying}
            resolving={form.resolving}
            value={form.text}
            onChangeText={form.setText}
            onReply={form.reply}
            onResolve={form.resolve}
          />
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}
