type LocationPickListener = (locationId: string) => void;

const listeners = new Map<string, LocationPickListener>();

export function listenLocationPick(session: string, listener: LocationPickListener): () => void {
  listeners.set(session, listener);
  return () => {
    if (listeners.get(session) === listener) {
      listeners.delete(session);
    }
  };
}

export function resolveLocationPick(session: string, locationId: string): void {
  listeners.get(session)?.(locationId);
}
