import type { PropertyDraft } from '@/features/properties/types/property.types';

type Listener = () => void;

const EMPTY: readonly PropertyDraft[] = [];
const sessions = new Map<string, readonly PropertyDraft[]>();
const listeners = new Set<Listener>();
let sequence = 0;

export function startPropertyDraftSession(): string {
  sequence += 1;
  const id = `detalhes-${sequence}-${Date.now().toString(36)}`;
  sessions.set(id, EMPTY);
  return id;
}

export function getPropertyDrafts(id: string | undefined): readonly PropertyDraft[] {
  return (id ? sessions.get(id) : undefined) ?? EMPTY;
}

export function savePropertyDraft(id: string, draft: PropertyDraft, index?: number): void {
  const drafts = getPropertyDrafts(id);

  write(
    id,
    index === undefined
      ? [...drafts, draft]
      : drafts.map((current, position) => (position === index ? draft : current)),
  );
}

export function removePropertyDraft(id: string, index: number): void {
  write(
    id,
    getPropertyDrafts(id).filter((_draft, position) => position !== index),
  );
}

export function endPropertyDraftSession(id: string): void {
  sessions.delete(id);
}

export function subscribePropertyDrafts(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function write(id: string, drafts: readonly PropertyDraft[]): void {
  if (sessions.has(id)) {
    sessions.set(id, drafts);
    listeners.forEach((listener) => listener());
  }
}
