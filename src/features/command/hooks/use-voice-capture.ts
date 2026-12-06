import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import {
  statusForVoiceError,
  transcriptOf,
  type VoiceProblemStatus,
  type VoiceStatus,
  voiceLevel,
} from '@/features/command/services/voice';
import type { AppLocale } from '@/shared/i18n/locale';
import { intlLocale } from '@/shared/i18n/intl';
import { useLocale } from '@/shared/i18n/use-locale';

const VOLUME_INTERVAL_MS = 120;

export function useVoiceCapture(onFinish: (text: string) => void) {
  const locale = useLocale();
  const [status, setStatus] = useState<VoiceStatus>('starting');
  const [transcript, setTranscript] = useState('');
  const level = useSharedValue(0);
  const latest = useRef('');
  const finished = useRef(false);

  useSpeechRecognitionEvent('start', () => setStatus('listening'));

  useSpeechRecognitionEvent('result', (event) => {
    latest.current = transcriptOf(event);
    setTranscript(latest.current);
  });

  useSpeechRecognitionEvent('volumechange', (event) => {
    level.set(withTiming(voiceLevel(event.value), { duration: VOLUME_INTERVAL_MS }));
  });

  useSpeechRecognitionEvent('error', (event) => {
    const next = statusForVoiceError(event.error);
    if (next) setStatus(next);
  });

  useSpeechRecognitionEvent('end', () => {
    level.set(withTiming(0, { duration: VOLUME_INTERVAL_MS }));
    if (latest.current && !finished.current) {
      finished.current = true;
      onFinish(latest.current);
      return;
    }
    setStatus((current) =>
      current === 'listening' || current === 'starting' ? 'silent' : current,
    );
  });

  useEffect(() => {
    let active = true;
    void startRecognition(locale).then((problem) => {
      if (active && problem) setStatus(problem);
    });
    return () => {
      active = false;
      ExpoSpeechRecognitionModule.abort();
    };
  }, [locale]);

  function retry(): void {
    latest.current = '';
    finished.current = false;
    setTranscript('');
    setStatus('starting');
    void startRecognition(locale).then((problem) => {
      if (problem) setStatus(problem);
    });
  }

  return {
    status,
    transcript,
    level,
    retry,
    stop: () => ExpoSpeechRecognitionModule.stop(),
  };
}

async function startRecognition(locale: AppLocale): Promise<VoiceProblemStatus | null> {
  const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
  if (!permission.granted) {
    return 'denied';
  }
  if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
    return 'unavailable';
  }
  ExpoSpeechRecognitionModule.start({
    lang: intlLocale(locale),
    interimResults: true,
    continuous: false,
    volumeChangeEventOptions: { enabled: true, intervalMillis: VOLUME_INTERVAL_MS },
  });
  return null;
}
