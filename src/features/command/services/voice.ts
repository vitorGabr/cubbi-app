import type { ExpoSpeechRecognitionErrorCode } from 'expo-speech-recognition';

const AUDIBLE_VOLUME_CEILING = 10;

export type CapturingStatus = 'starting' | 'listening';

export type VoiceProblemStatus = 'silent' | 'denied' | 'unavailable' | 'failed';

export type VoiceStatus = CapturingStatus | VoiceProblemStatus;

export function isCapturing(status: VoiceStatus): status is CapturingStatus {
  return status === 'starting' || status === 'listening';
}

export function voiceLevel(volume: number): number {
  return Math.min(Math.max(volume / AUDIBLE_VOLUME_CEILING, 0), 1);
}

export function transcriptOf(event: { results: readonly { transcript: string }[] }): string {
  return event.results[0]?.transcript.trim() ?? '';
}

export function statusForVoiceError(error: ExpoSpeechRecognitionErrorCode): VoiceStatus | null {
  switch (error) {
    case 'aborted':
      return null;
    case 'not-allowed':
    case 'service-not-allowed':
      return 'denied';
    case 'language-not-supported':
      return 'unavailable';
    case 'no-speech':
    case 'speech-timeout':
      return 'silent';
    default:
      return 'failed';
  }
}
