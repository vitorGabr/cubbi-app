import { EMPTY_REVIEW_STATE, type ReviewState } from '@/features/review/services/review-policy';
import type { ReviewMoment } from '@/shared/analytics/analytics';

const REVIEW_KEY = 'cubbi.review-prompt';

const MOMENTS = new Set<ReviewMoment>(['fifth_item', 'bibi_found', 'invite_accepted']);

let memory: ReviewState | null = null;

export async function readReviewState(): Promise<ReviewState> {
  if (memory) return memory;
  memory = parseReviewState(await readRaw(REVIEW_KEY)) ?? EMPTY_REVIEW_STATE;
  return memory;
}

export async function writeReviewState(state: ReviewState): Promise<void> {
  memory = state;
  try {
    const store = await import('expo-secure-store');
    store.setItem(REVIEW_KEY, JSON.stringify(state));
  } catch {
    return;
  }
}

async function readRaw(key: string): Promise<string | null> {
  try {
    const store = await import('expo-secure-store');
    return store.getItem(key);
  } catch {
    return null;
  }
}

function parseReviewState(raw: string | null): ReviewState | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;

    const record = value as Partial<ReviewState>;
    if (typeof record.sessions !== 'number' || typeof record.itemsCreated !== 'number') return null;

    return {
      sessions: record.sessions,
      itemsCreated: record.itemsCreated,
      lastPromptAt: typeof record.lastPromptAt === 'number' ? record.lastPromptAt : null,
      pendingMoment: isMoment(record.pendingMoment) ? record.pendingMoment : null,
    };
  } catch {
    return null;
  }
}

function isMoment(value: unknown): value is ReviewMoment {
  return typeof value === 'string' && MOMENTS.has(value as ReviewMoment);
}
