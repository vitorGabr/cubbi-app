import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, Text, View } from 'react-native';

import { VoiceOrb } from '@/features/voice/components/voice-orb';
import { VoiceWaveform } from '@/features/voice/components/voice-waveform';
import { useVoiceSearch } from '@/features/voice/hooks/use-voice-search';
import { isRetryablePhase, type VoicePhase } from '@/features/voice/services/voice-session';
import type { BibiPose } from '@/shared/components/ui/art';
import { BackHeader } from '@/shared/components/ui/back-header';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';

const POSES = {
  starting: 'ouvindo',
  listening: 'ouvindo',
  'no-speech': 'surpresa',
  failed: 'surpresa',
  denied: 'neutra',
  unavailable: 'neutra',
} as const satisfies Record<VoicePhase, BibiPose>;

export default function VoiceScreen() {
  const { t } = useTranslation('command');
  const voice = useVoiceSearch({ onTranscript: askBibi });
  const capturing = voice.phase === 'starting' || voice.phase === 'listening';

  return (
    <Screen contentClassName="items-center px-0" edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <BackHeader className="self-stretch" icon="close" onBack={() => router.back()} />
      <View className="flex-1 items-center justify-center gap-10 px-6">
        <VoiceOrb level={voice.level} pose={POSES[voice.phase]} />
        {capturing ? (
          <View accessibilityLiveRegion="polite" className="items-center gap-3.5">
            <Text className="font-sans text-subhead text-muted-foreground">
              {t('voice.listening')}
            </Text>
            <Text
              className={
                voice.transcript
                  ? 'text-center font-sans-semibold text-3xl leading-8.5 tracking-tight text-foreground'
                  : 'text-center font-sans text-subhead leading-5.5 text-muted-foreground'
              }>
              {voice.transcript ? `“${voice.transcript}”` : t('voice.hint')}
            </Text>
          </View>
        ) : (
          <VoiceProblem phase={voice.phase} onRestart={voice.restart} />
        )}
        {capturing ? (
          <VoiceWaveform active={voice.phase === 'listening'} level={voice.level} />
        ) : null}
      </View>
      <View className="h-32 items-center justify-center">
        {capturing ? (
          <Pressable
            accessibilityLabel={t('voice.stop')}
            accessibilityRole="button"
            className="size-18 items-center justify-center rounded-full bg-primary active:opacity-85"
            onPress={voice.stop}>
            <View className="size-5.5 rounded-sm bg-primary-foreground" />
          </Pressable>
        ) : (
          <Button label={t('voice.type')} variant="ghost" onPress={typeInstead} />
        )}
      </View>
    </Screen>
  );
}

type VoiceProblemProps = {
  phase: VoicePhase;
  onRestart: () => void;
};

function VoiceProblem({ phase, onRestart }: VoiceProblemProps) {
  const { t } = useTranslation('command');

  if (phase === 'denied') {
    return (
      <ProblemMessage
        actionLabel={t('voice.openSettings')}
        description={t('voice.deniedDescription')}
        title={t('voice.deniedTitle')}
        onAction={() => void Linking.openSettings().catch(() => undefined)}
      />
    );
  }

  if (phase === 'unavailable') {
    return (
      <ProblemMessage
        description={t('voice.unavailableDescription')}
        title={t('voice.unavailableTitle')}
      />
    );
  }

  return (
    <ProblemMessage
      actionLabel={isRetryablePhase(phase) ? t('voice.restart') : undefined}
      description={phase === 'no-speech' ? t('voice.noSpeech') : t('voice.failed')}
      onAction={onRestart}
    />
  );
}

type ProblemMessageProps = {
  title?: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

function ProblemMessage({ title, description, actionLabel, onAction }: ProblemMessageProps) {
  return (
    <View accessibilityLiveRegion="polite" className="items-center gap-3">
      {title ? (
        <Text className="text-center font-sans-bold text-2xl leading-7.5 tracking-snug text-foreground">
          {title}
        </Text>
      ) : null}
      <Text className="text-center font-sans text-subhead leading-5.5 text-muted-foreground">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button className="mt-2" icon="mic" label={actionLabel} onPress={onAction} />
      ) : null}
    </View>
  );
}

function askBibi(prompt: string): void {
  router.dismissTo({ pathname: '/assistant', params: { prompt, at: String(Date.now()) } });
}

function typeInstead(): void {
  router.replace('/search');
}
