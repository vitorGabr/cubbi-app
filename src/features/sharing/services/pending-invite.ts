import {
  readPendingInvite,
  writePendingInvite,
} from '@/features/sharing/services/pending-invite-storage';

type Listener = () => void;

let pendingInvite: string | undefined;
let loaded = false;
const listeners = new Set<Listener>();

export function getPendingInvite(): string | undefined {
  if (!loaded) {
    pendingInvite = readPendingInvite();
    loaded = true;
  }

  return pendingInvite;
}

export function savePendingInvite(code: string): void {
  updatePendingInvite(code);
}

export function clearPendingInvite(): void {
  updatePendingInvite(undefined);
}

export function subscribeToPendingInvite(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updatePendingInvite(code: string | undefined): void {
  if (code === getPendingInvite()) {
    return;
  }

  pendingInvite = code;
  writePendingInvite(code);
  listeners.forEach((listener) => listener());
}
