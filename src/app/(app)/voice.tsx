import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, Text, View } from 'react-native';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import { VoiceWaveform } from '@/features/command/components/voice-waveform';
import { useVoiceCapture } from '@/features/command/hooks/use-voice-capture';
import { isCapturing, type VoiceProblemStatus } from '@/features/command/services/voice';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Screen } from '@/shared/components/ui/screen';

const BIBI_SIZE = 200;

const PROBLEM_KEYS = {
  silent: { title: 'voice.silentTitle', body: 'voice.silentBody' },
  denied: { title: 'voice.deniedTitle', body: 'voice.deniedBody' },
  unavailable: { title: 'voice.unavailableTitle', body: 'voice.unavailableBody' },
  failed: { title: 'voice.failedTitle', body: 'voice.failedBody' },
} as const satisfies Record<VoiceProblemStatus, { title: string; body: string }>;

export default function VoiceScreen() {
  const { t } = useTranslation('nodes');
  const voice = useVoiceCapture((prompt) => {
    router.dismissTo({ pathname: '/assistant', params: { prompt, nonce: String(Date.now()) } });
  });

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <View className="flex-row pt-2">
        <IconButton
          accessibilityLabel={t('voice.close')}
          icon="close"
          onPress={() => router.back()}
        />
      </View>

      <View className="flex-1 items-center pt-10">
        <View className="size-65 items-center justify-center rounded-full border border-border">
          <View className="size-55 items-center justify-center rounded-full bg-accent">
            <BibiMascot pose={isCapturing(voice.status) ? 'ouvindo' : 'alerta'} size={BIBI_SIZE} />
          </View>
        </View>

        {isCapturing(voice.status) ? (
          <View accessibilityLiveRegion="polite" className="mt-8 items-center gap-3.5 px-2">
            <Text className="font-sans text-subhead text-muted-foreground">
              {voice.status === 'starting' ? t('voice.starting') : t('voice.listening')}
            </Text>
            <Text className="text-center font-sans-semibold text-3xl leading-8.5 tracking-snug text-foreground">
              {voice.transcript ? `“${voice.transcript}”` : t('voice.hint')}
            </Text>
          </View>
        ) : (
          <VoiceProblem status={voice.status} />
        )}
      </View>

      {isCapturing(voice.status) ? (
        <View className="items-center gap-10 pb-8">
          <VoiceWaveform level={voice.level} />
          <Pressable
            accessibilityLabel={t('voice.stop')}
            accessibilityRole="button"
            className="size-18 items-center justify-center rounded-full bg-primary active:bg-primary-strong"
            onPress={voice.stop}>
            <AppIcon colorClassName="accent-primary-foreground" name="stop" size={24} />
          </Pressable>
        </View>
      ) : (
        <View className="gap-3 pb-4">
          {voice.status === 'denied' ? (
            <Button label={t('voice.openSettings')} onPress={() => void Linking.openSettings()} />
          ) : voice.status === 'unavailable' ? null : (
            <Button label={t('voice.retry')} onPress={voice.retry} />
          )}
          <Button label={t('voice.close')} variant="secondary" onPress={() => router.back()} />
        </View>
      )}
    </Screen>
  );
}

function VoiceProblem({ status }: { status: VoiceProblemStatus }) {
  const { t } = useTranslation('nodes');
  const keys = PROBLEM_KEYS[status];

  return (
    <View accessibilityLiveRegion="polite" className="mt-8 items-center gap-2.5 px-4">
      <Text className="text-center font-sans-bold text-2xl tracking-snug text-foreground">
        {t(keys.title)}
      </Text>
      <Text className="text-center font-sans text-subhead leading-5.5 text-muted-foreground">
        {t(keys.body)}
      </Text>
    </View>
  );
}
