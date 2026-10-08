import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

import { InvitePreviewDetails } from '@/features/sharing/components/invite-preview-details';
import { InvitePreviewHero } from '@/features/sharing/components/invite-preview-hero';
import { InvitePreviewStatus } from '@/features/sharing/components/invite-preview-status';
import { invitePreviewQueryOptions } from '@/features/sharing/hooks/share.query-options';
import {
  useAcceptInviteMutation,
  useDeclineInviteMutation,
} from '@/features/sharing/hooks/use-share-mutations';
import type { ShareInvitePreview } from '@/features/sharing/types/share.types';
import { Button } from '@/shared/components/ui/button';
import { Spinner } from '@/shared/components/ui/spinner';
import { getApiErrorMessage, normalizeApiError } from '@/shared/services/api-error';

type InvitePreviewScreenProps = {
  code: string;
};

type InviteFailure = 'not-found' | 'unavailable' | 'other';

const GONE_STATUS = 410;

function failureOf(error: unknown): InviteFailure {
  const { code, statusCode } = normalizeApiError(error);
  if (code === 'share-invite-not-found') return 'not-found';
  if (code === 'share-invite-unavailable' || statusCode === GONE_STATUS) return 'unavailable';
  return 'other';
}

function leave(): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}

export function InvitePreviewScreen({ code }: InvitePreviewScreenProps) {
  const gradient = useCSSVariable([
    '--color-primary-gradient-from',
    '--color-primary-gradient-to',
  ]) as [string, string];
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={gradient}
      end={{ x: 0.9, y: 1 }}
      start={{ x: 0.1, y: 0 }}
      style={{ flex: 1 }}>
      <StatusBar style="light" />
      <View
        accessibilityElementsHidden
        className="absolute inset-0"
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none">
        <View className="absolute -left-11 -top-5 h-120 w-120 rounded-full border border-white/10" />
        <View className="absolute left-4 top-10 h-90 w-90 rounded-full border border-white/15" />
      </View>
      <View
        className="flex-1"
        style={{ paddingTop: insets.top + 56, paddingBottom: Math.max(insets.bottom, 12) }}>
        <InvitePreviewBody code={code} />
      </View>
    </LinearGradient>
  );
}

function InvitePreviewBody({ code }: { code: string }) {
  const query = useQuery(invitePreviewQueryOptions(code));
  const accept = useAcceptInviteMutation();

  if (query.isPending) {
    return (
      <View className="flex-1 items-center justify-center">
        <Spinner colorClassName="accent-white" size="lg" />
      </View>
    );
  }

  if (query.isError) {
    return (
      <InvitePreviewFailure
        error={query.error}
        failure={failureOf(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const preview = query.data;
  const acceptFailure = accept.isError ? failureOf(accept.error) : undefined;

  if (!preview.alreadyMember && (preview.state !== 'pending' || acceptFailure === 'unavailable')) {
    return <InvitePreviewFailure failure="unavailable" />;
  }

  return (
    <InvitePreviewInvite
      acceptError={acceptFailure === 'other' ? accept.error : null}
      accepting={accept.isPending}
      code={code}
      preview={preview}
      onAccept={() =>
        accept.mutate(code, { onSuccess: (share) => router.replace(`/shares/${share.id}`) })
      }
    />
  );
}

type InvitePreviewFailureProps = {
  failure: InviteFailure;
  error?: unknown;
  onRetry?: () => void;
};

function InvitePreviewFailure({ failure, error, onRetry }: InvitePreviewFailureProps) {
  const { t } = useTranslation(['invites', 'common']);

  return (
    <View className="flex-1 justify-between">
      <View className="pt-12">
        {failure === 'other' ? (
          <InvitePreviewStatus
            description={getApiErrorMessage(error)}
            icon="cloud-off"
            title={t('common:unknownError')}
          />
        ) : failure === 'not-found' ? (
          <InvitePreviewStatus
            description={t('invites:preview.notFound.description')}
            icon="search"
            title={t('invites:preview.notFound.title')}
          />
        ) : (
          <InvitePreviewStatus
            description={t('invites:preview.unavailable.description')}
            icon="clock"
            title={t('invites:preview.unavailable.title')}
          />
        )}
      </View>
      <View className="gap-1 px-5">
        {failure === 'other' && onRetry ? (
          <Button label={t('common:retry')} variant="inverse" onPress={onRetry} />
        ) : null}
        <InvitePreviewDismiss label={t('invites:preview.close')} onPress={leave} />
      </View>
    </View>
  );
}

type InvitePreviewInviteProps = {
  code: string;
  preview: ShareInvitePreview;
  accepting: boolean;
  acceptError: unknown;
  onAccept: () => void;
};

function InvitePreviewInvite({
  code,
  preview,
  accepting,
  acceptError,
  onAccept,
}: InvitePreviewInviteProps) {
  const { t } = useTranslation('invites');
  const decline = useDeclineInviteMutation();
  const { alreadyMember, share } = preview;
  const error = acceptError ?? decline.error;
  const joinLabel = alreadyMember
    ? share.kind === 'room'
      ? t('preview.open.room')
      : t('preview.open.home')
    : share.kind === 'room'
      ? t('preview.join.room')
      : t('preview.join.home');

  return (
    <View className="flex-1 justify-between">
      <View className="gap-7">
        <InvitePreviewHero preview={preview} />
        <InvitePreviewDetails preview={preview} />
      </View>
      <View className="gap-1 px-5">
        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            className="pb-2 text-center font-sans-medium text-sm text-white">
            {getApiErrorMessage(error)}
          </Text>
        ) : null}
        <Button
          disabled={decline.isPending}
          label={joinLabel}
          pending={accepting}
          variant="inverse"
          onPress={alreadyMember ? () => router.replace(`/shares/${share.id}`) : onAccept}
        />
        <InvitePreviewDismiss
          disabled={accepting || decline.isPending}
          label={t('preview.notNow')}
          onPress={alreadyMember ? leave : () => decline.mutate(code, { onSuccess: leave })}
        />
      </View>
    </View>
  );
}

type InvitePreviewDismissProps = {
  label: string;
  disabled?: boolean;
  onPress: () => void;
};

function InvitePreviewDismiss({ label, disabled = false, onPress }: InvitePreviewDismissProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className="h-11 items-center justify-center active:opacity-70 disabled:opacity-50"
      disabled={disabled}
      onPress={onPress}>
      <Text className="font-sans-semibold text-subhead text-white">{label}</Text>
    </Pressable>
  );
}
