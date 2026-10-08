import type { ShareNodeLocation } from '@/features/sharing/types/share-request.types';

const PATH_SEPARATOR = ' · ';

type PathStep = ShareNodeLocation['path'][number];

export function locationLabel(path: readonly PathStep[], shareNodeId?: string): string {
  const [first] = path;
  const inner = first?.id === shareNodeId && path.length > 1 ? path.slice(1) : path;

  return inner.map((step) => step.title).join(PATH_SEPARATOR);
}

export function parentIdOf(path: readonly PathStep[]): string | undefined {
  return path.at(-1)?.id;
}
