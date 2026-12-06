import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type SharedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import {
  normalizeVoiceLevel,
  speechLanguageFor,
  type VoicePhase,
  voicePhaseForError,
} from '@/features/voice/services/voice-session';
import { getDeviceLanguageTags } from '@/shared/i18n/device-locale';
import { getLocale } from '@/shared/i18n/locale-preference';

const VOLUME_INTERVAL_MS = 100;
const LEVEL_ANIMATION_MS = 120;

type VoiceSearchOptions = {
  onTranscript: (transcript: string) => void;
};

export type VoiceSearch = {
  phase: VoicePhase;
  transcript: string;
  level: SharedValue<number>;
  stop: () => void;
  restart: () => void;
};

export function useVoiceSearch({ onTranscript }: VoiceSearchOptions): VoiceSearch {
  const [phase, setPhase] = useState<VoicePhase>(initialPhase);
  const [transcript, setTranscript] = useState('');
  const level = useSharedValue(0);
  const latestTranscript = useRef('');
  const settled = useRef(false);
  const mounted = useRef(true);

  const listen = useCallback((): void => {
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) return;

    void ExpoSpeechRecognitionModule.requestPermissionsAsync()
      .then((permission) => {
        if (!mounted.current) return;
        if (!permission.granted) {
          settled.current = true;
          setPhase('denied');
          return;
        }
        ExpoSpeechRecognitionModule.start({
          lang: speechLanguageFor(getLocale(), getDeviceLanguageTags()),
          interimResults: true,
          continuous: false,
          volumeChangeEventOptions: { enabled: true, intervalMillis: VOLUME_INTERVAL_MS },
        });
      })
      .catch(() => {
        if (!mounted.current) return;
        settled.current = true;
        setPhase('failed');
      });
  }, []);

  useEffect(() => {
    mounted.current = true;
    listen();
    return () => {
      mounted.current = false;
      settled.current = true;
      ExpoSpeechRecognitionModule.abort();
    };
  }, [listen]);

  function restart(): void {
    settled.current = false;
    latestTranscript.current = '';
    setTranscript('');
    setPhase(initialPhase());
    listen();
  }

  useSpeechRecognitionEvent('start', () => setPhase('listening'));

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript ?? '';
    latestTranscript.current = text;
    setTranscript(text);
  });

  useSpeechRecognitionEvent('volumechange', (event) => {
    level.set(withTiming(normalizeVoiceLevel(event.value), { duration: LEVEL_ANIMATION_MS }));
  });

  useSpeechRecognitionEvent('error', (event) => {
    const next = voicePhaseForError(event.error);
    if (next && !settled.current) {
      settled.current = true;
      setPhase(next);
    }
  });

  useSpeechRecognitionEvent('end', () => {
    level.set(withTiming(0, { duration: LEVEL_ANIMATION_MS }));
    if (settled.current) return;
    settled.current = true;
    const text = latestTranscript.current.trim();
    if (text) {
      onTranscript(text);
    } else {
      setPhase('no-speech');
    }
  });

  return {
    phase,
    transcript,
    level,
    stop: () => ExpoSpeechRecognitionModule.stop(),
    restart,
  };
}

function initialPhase(): VoicePhase {
  return ExpoSpeechRecognitionModule.isRecognitionAvailable() ? 'starting' : 'unavailable';
}
