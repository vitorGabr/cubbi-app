import { describe, expect, it } from 'bun:test';
import { createPushDeviceSession } from '@/features/reminders/services/push-device-session';

function setup() {
  const devices = new Map<string, string>();
  const removed: string[] = [];
  const session = createPushDeviceSession({
    read: (userId) => devices.get(userId) ?? null,
    write: (userId, deviceId) => {
      if (deviceId) devices.set(userId, deviceId);
      else devices.delete(userId);
    },
    remove: (deviceId) => {
      removed.push(deviceId);
      return Promise.resolve();
    },
  });
  return { session, devices, removed };
}

describe('dispositivo push da sessão', () => {
  it('aguarda o registro pendente antes de desativar no logout', async () => {
    const { session, devices, removed } = setup();
    const registration = Promise.withResolvers<string | null>();
    const registering = session.register('user-a', () => registration.promise);
    const removing = session.remove('user-a');
    expect(removed).toEqual([]);
    registration.resolve('device-a');
    await Promise.all([registering, removing]);
    expect(removed).toEqual(['device-a']);
    expect(devices.has('user-a')).toBe(false);
  });

  it('desativa somente o dispositivo da conta que está saindo', async () => {
    const { session, devices, removed } = setup();
    devices.set('user-a', 'device-a');
    devices.set('user-b', 'device-b');
    await session.remove('user-a');
    expect(removed).toEqual(['device-a']);
    expect(devices.get('user-b')).toBe('device-b');
  });

  it('registra novamente depois de sair e entrar', async () => {
    const { session, devices } = setup();
    await session.register('user-a', () => Promise.resolve('device-a'));
    await session.remove('user-a');
    await session.register('user-a', () => Promise.resolve('device-a'));
    expect(devices.get('user-a')).toBe('device-a');
  });

  it('preserva o registro e interrompe a saída quando a desativação falha', async () => {
    let device: string | null = 'device-a';
    const failure = new Error('offline');
    const session = createPushDeviceSession({
      read: () => device,
      write: (_, value) => {
        device = value;
      },
      remove: () => Promise.reject(failure),
    });
    const error = await session.remove('user-a').catch((caught: unknown) => caught);
    expect(error).toBe(failure);
    expect(device).toBe('device-a');
  });
});
