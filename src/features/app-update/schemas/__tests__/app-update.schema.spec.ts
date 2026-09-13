import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';

import { appUpdatePayloadSchema } from '@/features/app-update/schemas/app-update.schema';

const storeUrl = 'https://play.google.com/store/apps/details?id=app';

describe('appUpdatePayloadSchema', () => {
  it('aceita o bloco mínimo de uma plataforma e preenche os defaults', () => {
    const parsed = v.parse(appUpdatePayloadSchema, {
      android: { latestVersion: '1.4.0', storeUrl },
    });

    expect(parsed.android?.required).toBe(false);
    expect(parsed.android?.title).toBe('Nova versão disponível');
    expect(parsed.android?.message.length).toBeGreaterThan(0);
    expect(parsed.ios).toBeUndefined();
  });

  it('mantém textos e modo bloqueante próprios por plataforma', () => {
    const parsed = v.parse(appUpdatePayloadSchema, {
      ios: {
        latestVersion: '1.4.0',
        required: true,
        title: 'Atualização obrigatória',
        message: 'Essa versão parou de funcionar com o servidor.',
        storeUrl: 'https://apps.apple.com/app/id123',
      },
      android: { latestVersion: '1.3.0', storeUrl },
    });

    expect(parsed.ios?.required).toBe(true);
    expect(parsed.ios?.title).toBe('Atualização obrigatória');
    expect(parsed.android?.required).toBe(false);
    expect(parsed.android?.title).toBe('Nova versão disponível');
  });

  it('rejeita bloco sem versão ou sem loja', () => {
    expect(v.safeParse(appUpdatePayloadSchema, { android: { storeUrl } }).success).toBe(false);
    expect(
      v.safeParse(appUpdatePayloadSchema, { android: { latestVersion: '1.4.0' } }).success,
    ).toBe(false);
  });

  it('rejeita URL de loja inválida', () => {
    const result = v.safeParse(appUpdatePayloadSchema, {
      android: { latestVersion: '1.4.0', storeUrl: 'nao-e-url' },
    });

    expect(result.success).toBe(false);
  });
});
