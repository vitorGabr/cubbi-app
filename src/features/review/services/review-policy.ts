import type { ReviewMoment } from '@/shared/analytics/analytics';

export const REVIEW_MIN_SESSIONS = 2;
export const REVIEW_ITEM_THRESHOLD = 5;
export const REVIEW_INTERVAL_MS = 90 * 24 * 60 * 60 * 1000;

export type ReviewState = {
  sessions: number;
  lastPromptAt: number | null;
  itemsCreated: number;
  pendingMoment: ReviewMoment | null;
};

export const EMPTY_REVIEW_STATE: ReviewState = {
  sessions: 0,
  lastPromptAt: null,
  itemsCreated: 0,
  pendingMoment: null,
};

export type ReviewDecision =
  | { type: 'ignore' }
  | { type: 'defer'; state: ReviewState }
  | { type: 'prompt'; state: ReviewState };

export function withSession(state: ReviewState): ReviewState {
  return { ...state, sessions: state.sessions + 1 };
}

export function withCreatedItems(
  state: ReviewState,
  count: number,
): { state: ReviewState; crossedFifth: boolean } {
  const itemsCreated = state.itemsCreated + count;
  return {
    state: { ...state, itemsCreated },
    crossedFifth:
      state.itemsCreated < REVIEW_ITEM_THRESHOLD && itemsCreated >= REVIEW_ITEM_THRESHOLD,
  };
}

export function decideReview(
  state: ReviewState,
  moment: ReviewMoment,
  now: number,
): ReviewDecision {
  if (state.lastPromptAt !== null && now - state.lastPromptAt < REVIEW_INTERVAL_MS) {
    return { type: 'ignore' };
  }

  if (state.sessions < REVIEW_MIN_SESSIONS) {
    if (state.pendingMoment !== null) return { type: 'ignore' };
    return { type: 'defer', state: { ...state, pendingMoment: moment } };
  }

  return {
    type: 'prompt',
    state: { ...state, lastPromptAt: now, pendingMoment: null },
  };
}
