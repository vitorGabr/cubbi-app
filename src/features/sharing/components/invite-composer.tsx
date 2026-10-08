import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { InviteEmailField } from '@/features/sharing/components/invite-email-field';
import { InviteQrCard } from '@/features/sharing/components/invite-qr-card';
import { InviteLinkBox } from '@/features/sharing/components/invite-link-box';
import { InviteRolePicker } from '@/features/sharing/components/invite-role-picker';
import { InviteRoomPicker } from '@/features/sharing/components/invite-room-picker';
import { InviteShareTargets } from '@/features/sharing/components/invite-share-targets';
import { useInviteComposer } from '@/features/sharing/hooks/use-invite-composer';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { Spinner } from '@/shared/components/ui/spinner';
import { getApiErrorMessage } from '@/shared/services/api-error';

type InviteComposerProps = {
  shareId: string;
  edges: ('top' | 'bottom' | 'left' | 'right')[];
  onClose: () => void;
};

export function InviteComposer({ shareId, edges, onClose }: InviteComposerProps) {
  const { t } = useTranslation(['invites', 'common']);
  const composer = useInviteComposer(shareId, onClose);
  const { share } = composer;
  const error = composer.error ?? composer.loadError;
  const emailMode = composer.mode === 'email';
  const canSend = emailMode ? composer.canSendEmail : composer.canShare;

  return (
    <Screen edges={edges}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1">
        <View className="flex-row items-center justify-between pb-3 pt-5">
          <Text className="min-w-0 flex-1 font-sans-extrabold text-xl text-foreground">
            {t(`invites:invite.title.${share?.kind ?? 'home'}`)}
          </Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onClose}>
            <Text className="font-sans-semibold text-subhead text-primary">
              {t('common:cancel')}
            </Text>
          </Pressable>
        </View>

        {share ? (
          <ScrollView
            contentContainerClassName="gap-5 pb-4 pt-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {emailMode ? (
              <InviteEmailField
                value={composer.email}
                onChange={composer.setEmail}
                onSubmit={() => void composer.send()}
                onUseLink={() => composer.setMode('link')}
              />
            ) : (
              <View className="gap-3">
                <InviteLinkBox
                  disabled={!composer.canShare || composer.pending}
                  copied={composer.copied}
                  pending={composer.pending}
                  url={composer.link?.url}
                  onCopy={() => void composer.copyLink()}
                />
                <InviteShareTargets
                  disabled={!composer.canShare || composer.pending}
                  onEmail={() => composer.setMode('email')}
                  onQrCode={() => void composer.showQrCode()}
                  onWhatsApp={() => void composer.sendWhatsApp()}
                />
                {composer.qrUrl ? (
                  <InviteQrCard url={composer.qrUrl} onClose={composer.hideQrCode} />
                ) : null}
              </View>
            )}
            <InviteRolePicker kind={share.kind} role={composer.role} onChange={composer.setRole} />
            {composer.wholeHome && composer.rooms ? (
              <InviteRoomPicker
                rooms={composer.rooms}
                selectedIds={composer.roomIds}
                onToggle={composer.toggleRoom}
              />
            ) : null}
            <FormError message={error ? getApiErrorMessage(error) : undefined} />
          </ScrollView>
        ) : (
          <View className="flex-1 items-center justify-center">
            {error ? <FormError message={getApiErrorMessage(error)} /> : <Spinner />}
          </View>
        )}

        <View className="pb-2 pt-2">
          <Button
            disabled={!canSend}
            label={t('invites:invite.send')}
            pending={composer.pending}
            onPress={() => void composer.send()}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
