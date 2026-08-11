import { describe, expect, it } from 'bun:test';

import { resolvePlatformUpdate } from '@/features/app-update/services/resolve-platform-update';

const iosStore = 'https://apps.apple.com/app/id123';
const androidStore = 'https://play.google.com/store/apps/details?id=app';

const payload = {
  ios: { latestVersion: '1.4.0', required: true, storeUrl: iosStore },
  android: { latestVersion: '1.3.0', storeUrl: androidStore },
};

describe('resolvePlatformUpdate', () => {
  it('usa o bloco da plataforma atual', () => {
    expect(resolvePlatformUpdate(payload, 'ios', '1.3.0')?.storeUrl).toBe(iosStore);
    expect(resolvePlatformUpdate(payload, 'android', '1.2.0')?.storeUrl).toBe(androidStore);
  });

  it('permite bloquear só uma plataforma', () => {
    expect(resolvePlatformUpdate(payload, 'ios', '1.3.0')?.required).toBe(true);
    expect(resolvePlatformUpdate(payload, 'android', '1.2.0')?.required).toBe(false);
  });

  it('respeita a versão de cada plataforma de forma independente', () => {
    // A 1.3.0 já está em dia no Android, mas está atrasada no iOS.
    expect(resolvePlatformUpdate(payload, 'android', '1.3.0')).toBeNull();
    expect(resolvePlatformUpdate(payload, 'ios', '1.3.0')).not.toBeNull();
  });

  it('não mostra nada para a plataforma ausente na flag', () => {
    const onlyAndroid = { android: payload.android };

    expect(resolvePlatformUpdate(onlyAndroid, 'ios', '1.0.0')).toBeNull();
    expect(resolvePlatformUpdate(onlyAndroid, 'android', '1.0.0')).not.toBeNull();
  });

  it('ignora plataformas fora de ios/android', () => {
    expect(resolvePlatformUpdate(payload, 'web', '1.0.0')).toBeNull();
  });

  it('devolve null quando a versão instalada já está em dia', () => {
    expect(resolvePlatformUpdate(payload, 'ios', '1.4.0')).toBeNull();
    expect(resolvePlatformUpdate(payload, 'ios', '2.0.0')).toBeNull();
  });

  it('devolve null para payload inválido em vez de arriscar um modal errado', () => {
    expect(resolvePlatformUpdate(null, 'ios', '1.0.0')).toBeNull();
    expect(resolvePlatformUpdate({ ios: { latestVersion: '1.4.0' } }, 'ios', '1.0.0')).toBeNull();
    expect(
      resolvePlatformUpdate(
        { ios: { latestVersion: '1.4.0', storeUrl: 'nao-e-url' } },
        'ios',
        '1.0.0',
      ),
    ).toBeNull();
  });
});
