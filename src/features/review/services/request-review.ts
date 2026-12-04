import {
  decideReview,
  withCreatedItems,
  withSession,
} from '@/features/review/services/review-policy';
import { readReviewState, writeReviewState } from '@/features/review/services/review-storage';
import { track, type ReviewMoment } from '@/shared/analytics/analytics';

let recorded = false;
let showing = false;
let gate: Promise<void> = Promise.resolve();

export function recordAppSession(): void {
  if (recorded) return;
  recorded = true;
  exclusive(async () => {
    const state = await readReviewState();
    await writeReviewState(withSession(state));
  });
}

export function recordItemsCreated(count: number): void {
  if (count < 1) return;
  exclusive(async () => {
    const current = await readReviewState();
    const { state, crossedFifth } = withCreatedItems(current, count);
    await writeReviewState(state);
    if (crossedFifth) await presentReview('fifth_item');
    else if (state.pendingMoment) await presentReview(state.pendingMoment);
  });
}

export function maybeRequestReview(moment: ReviewMoment): void {
  exclusive(() => presentReview(moment));
}

function exclusive(task: () => Promise<void>): void {
  gate = gate.then(task).then(
    () => undefined,
    () => undefined,
  );
}

async function presentReview(moment: ReviewMoment): Promise<void> {
  const decision = decideReview(await readReviewState(), moment, Date.now());
  if (decision.type === 'ignore') return;
  if (decision.type === 'defer') {
    await writeReviewState(decision.state);
    return;
  }
  if (showing) return;

  showing = true;
  try {
    const available = await reviewAvailable();
    if (!available) return;

    const again = decideReview(await readReviewState(), moment, Date.now());
    if (again.type !== 'prompt') return;

    await writeReviewState(again.state);
    track('review_prompt_shown', { moment });
    const store = await import('expo-store-review');
    await store.requestReview();
  } catch {
    return;
  } finally {
    showing = false;
  }
}

async function reviewAvailable(): Promise<boolean> {
  try {
    const store = await import('expo-store-review');
    return store.isAvailableAsync();
  } catch {
    return false;
  }
}
