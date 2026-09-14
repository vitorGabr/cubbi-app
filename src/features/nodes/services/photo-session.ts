import type { DraftPhoto } from '@/features/nodes/services/photo-draft';
import type { NodeImage } from '@/features/nodes/types/node.types';

/**
 * Rascunho de fotos compartilhado entre as telas de um mesmo fluxo (detalhe, câmera, "Fotos do
 * item", cadastro). As rotas não devolvem valores, então elas leem e escrevem aqui pelo id que
 * recebem por parâmetro.
 */
export type PhotoSession = {
  id: string;
  nodeId: string | null;
  parentId: string | null;
  title: string;
  savedImages: NodeImage[];
  photos: DraftPhoto[];
};

type Listener = () => void;

const sessions = new Map<string, PhotoSession>();
const listeners = new Set<Listener>();
let sequence = 0;

export function startPhotoSession(init: Omit<PhotoSession, 'id'>): string {
  sequence += 1;
  const id = `fotos-${sequence}-${Date.now().toString(36)}`;
  sessions.set(id, { ...init, id });
  notify();
  return id;
}

export function getPhotoSession(id: string): PhotoSession | undefined {
  return sessions.get(id);
}

export function updatePhotoSession(
  id: string,
  changes: Partial<Pick<PhotoSession, 'photos' | 'savedImages'>>,
): void {
  const session = sessions.get(id);

  if (session) {
    sessions.set(id, { ...session, ...changes });
    notify();
  }
}

export function endPhotoSession(id: string): void {
  if (sessions.delete(id)) {
    notify();
  }
}

export function subscribePhotoSessions(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify(): void {
  listeners.forEach((listener) => listener());
}
