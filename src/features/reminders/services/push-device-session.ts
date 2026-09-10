type PushDeviceSessionDependencies = {
  read: (userId: string) => string | null;
  write: (userId: string, deviceId: string | null) => void;
  remove: (deviceId: string) => Promise<void>;
};

export function createPushDeviceSession(dependencies: PushDeviceSessionDependencies) {
  const pending = new Map<string, Promise<void>>();

  function register(userId: string, registration: () => Promise<string | null>): Promise<void> {
    const previous = pending.get(userId);
    if (previous) return previous;

    const task = registration().then((deviceId) => {
      if (deviceId) dependencies.write(userId, deviceId);
    });
    pending.set(userId, task);
    void task.finally(() => pending.delete(userId)).catch(() => undefined);
    return task;
  }

  async function remove(userId: string): Promise<void> {
    await pending.get(userId);
    const deviceId = dependencies.read(userId);
    if (!deviceId) return;
    await dependencies.remove(deviceId);
    dependencies.write(userId, null);
  }

  return { register, remove };
}
