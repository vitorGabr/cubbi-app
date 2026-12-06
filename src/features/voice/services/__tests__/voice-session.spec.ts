import { describe, expect, it } from 'bun:test';

import {
  isRetryablePhase,
  normalizeVoiceLevel,
  speechLanguageFor,
  voicePhaseForError,
} from '@/features/voice/services/voice-session';

describe('sessão de voz', () => {
  it('traduz os erros do reconhecimento em estados da tela', () => {
    expect(voicePhaseForError('not-allowed')).toBe('denied');
    expect(voicePhaseForError('service-not-allowed')).toBe('unavailable');
    expect(voicePhaseForError('language-not-supported')).toBe('unavailable');
    expect(voicePhaseForError('no-speech')).toBe('no-speech');
    expect(voicePhaseForError('speech-timeout')).toBe('no-speech');
    expect(voicePhaseForError('network')).toBe('failed');
  });

  it('ignora o cancelamento feito pelo próprio app', () => {
    expect(voicePhaseForError('aborted')).toBeNull();
  });

  it('converte o volume do microfone para uma escala de 0 a 1', () => {
    expect(normalizeVoiceLevel(-5)).toBe(0);
    expect(normalizeVoiceLevel(-2)).toBe(0);
    expect(normalizeVoiceLevel(4)).toBe(0.5);
    expect(normalizeVoiceLevel(10)).toBe(1);
    expect(normalizeVoiceLevel(14)).toBe(1);
  });

  it('prefere a variante regional do aparelho para o idioma do app', () => {
    expect(speechLanguageFor('es', ['pt-BR', 'es-MX'])).toBe('es-MX');
    expect(speechLanguageFor('en', ['en_GB'])).toBe('en-GB');
    expect(speechLanguageFor('pt-BR', ['pt-PT'])).toBe('pt-PT');
  });

  it('usa a variante padrão quando o aparelho não fala o idioma do app', () => {
    expect(speechLanguageFor('pt-BR', ['en-US'])).toBe('pt-BR');
    expect(speechLanguageFor('en', ['en'])).toBe('en-US');
    expect(speechLanguageFor('es', [])).toBe('es-ES');
  });

  it('só oferece tentar de novo quando a falha é passageira', () => {
    expect(isRetryablePhase('no-speech')).toBeTrue();
    expect(isRetryablePhase('failed')).toBeTrue();
    expect(isRetryablePhase('denied')).toBeFalse();
    expect(isRetryablePhase('unavailable')).toBeFalse();
  });
});
