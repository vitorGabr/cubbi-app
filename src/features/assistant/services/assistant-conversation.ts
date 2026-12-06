import type {
  AssistantReference,
  AssistantStatus,
  BibiReaction,
} from '@/features/assistant/types/assistant.types';
import type { BibiPose } from '@/shared/components/ui/art';

export const ASSISTANT_MESSAGE_MAX_LENGTH = 1_000;

const PROCESSING_POSES = {
  thinking: 'piscando',
  searching: 'procurando',
  answering: 'neutra',
  finished: 'procurando',
} as const satisfies Record<AssistantStatus, BibiPose>;

export function primaryReferences(references: readonly AssistantReference[]): AssistantReference[] {
  const ancestorIds = new Set(
    references.flatMap((reference) => reference.path.slice(0, -1).map((step) => step.id)),
  );
  return references.filter((reference) => !ancestorIds.has(reference.id));
}

export function referenceLocation(reference: AssistantReference): string[] {
  return reference.path.slice(0, -1).map((step) => step.title);
}

export function isEnvironmentReference(reference: AssistantReference): boolean {
  return reference.path.length <= 1;
}

export function bibiPose({
  pending,
  processing,
  reaction,
  typing,
  started,
}: {
  pending: boolean;
  processing?: AssistantStatus;
  reaction: BibiReaction | null;
  typing: boolean;
  started: boolean;
}): BibiPose {
  if (pending) {
    return PROCESSING_POSES[processing ?? 'searching'];
  }
  if (reaction) {
    return reaction;
  }
  if (typing) {
    return 'ouvindo';
  }
  return started ? 'neutra' : 'oi';
}
