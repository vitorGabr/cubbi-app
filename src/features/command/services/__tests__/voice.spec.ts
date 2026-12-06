import { describe, expect, it } from 'bun:test';

import {
  isCapturing,
  statusForVoiceError,
  transcriptOf,
  voiceLevel,
} from '@/features/command/services/voice';

describe('voiceLevel', () => {
  it('trata volume negativo como silêncio', () => {
    expect(voiceLevel(-2)).toBe(0);
    expect(voiceLevel(0)).toBe(0);
  });

  it('normaliza o volume audível entre 0 e 1', () => {
    expect(voiceLevel(5)).toBe(0.5);
    expect(voiceLevel(10)).toBe(1);
    expect(voiceLevel(14)).toBe(1);
  });
});

describe('transcriptOf', () => {
  it('usa a transcrição mais provável, sem espaços nas pontas', () => {
    expect(
      transcriptOf({ results: [{ transcript: ' onde deixei a chave ' }, { transcript: 'outra' }] }),
    ).toBe('onde deixei a chave');
  });

  it('devolve vazio quando não há resultado', () => {
    expect(transcriptOf({ results: [] })).toBe('');
  });
});

describe('statusForVoiceError', () => {
  it('ignora o cancelamento feito pelo próprio app', () => {
    expect(statusForVoiceError('aborted')).toBeNull();
  });

  it('separa permissão negada, idioma sem suporte e silêncio', () => {
    expect(statusForVoiceError('not-allowed')).toBe('denied');
    expect(statusForVoiceError('service-not-allowed')).toBe('denied');
    expect(statusForVoiceError('language-not-supported')).toBe('unavailable');
    expect(statusForVoiceError('no-speech')).toBe('silent');
    expect(statusForVoiceError('speech-timeout')).toBe('silent');
  });

  it('trata o resto como falha', () => {
    expect(statusForVoiceError('network')).toBe('failed');
    expect(statusForVoiceError('audio-capture')).toBe('failed');
  });
});

describe('isCapturing', () => {
  it('só considera captura enquanto prepara ou ouve', () => {
    expect(isCapturing('starting')).toBeTrue();
    expect(isCapturing('listening')).toBeTrue();
    expect(isCapturing('silent')).toBeFalse();
    expect(isCapturing('denied')).toBeFalse();
  });
});
