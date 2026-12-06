import type { AppLocale } from '@/shared/i18n/locale';

export type VoicePhase =
  | 'starting'
  | 'listening'
  | 'denied'
  | 'unavailable'
  | 'no-speech'
  | 'failed';

const MIN_VOLUME = -2;
const MAX_VOLUME = 10;

const DEFAULT_SPEECH_LANGUAGE = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
} as const satisfies Record<AppLocale, string>;

const UNAVAILABLE_ERRORS = new Set(['service-not-allowed', 'language-not-supported']);
const SILENT_ERRORS = new Set(['no-speech', 'speech-timeout']);

export function voicePhaseForError(code: string): VoicePhase | null {
  if (code === 'aborted') return null;
  if (code === 'not-allowed') return 'denied';
  if (UNAVAILABLE_ERRORS.has(code)) return 'unavailable';
  if (SILENT_ERRORS.has(code)) return 'no-speech';
  return 'failed';
}

export function normalizeVoiceLevel(volume: number): number {
  const level = (volume - MIN_VOLUME) / (MAX_VOLUME - MIN_VOLUME);
  return Math.min(1, Math.max(0, level));
}

export function speechLanguageFor(
  locale: AppLocale,
  deviceLanguageTags: readonly string[],
): string {
  const language = locale.split('-')[0]?.toLowerCase();
  const deviceMatch = deviceLanguageTags.find(
    (tag) => tag.toLowerCase().split(/[-_]/)[0] === language && /[-_]/.test(tag),
  );
  return deviceMatch?.replace('_', '-') ?? DEFAULT_SPEECH_LANGUAGE[locale];
}

export function isRetryablePhase(phase: VoicePhase): boolean {
  return phase === 'no-speech' || phase === 'failed';
}
