import { describe, expect, it } from 'bun:test';

import {
  decideReview,
  EMPTY_REVIEW_STATE,
  REVIEW_INTERVAL_MS,
  REVIEW_ITEM_THRESHOLD,
  withCreatedItems,
  withSession,
} from '@/features/review/services/review-policy';

const NOW = Date.UTC(2026, 5, 1);

describe('pedido de avaliação', () => {
  it('adia o pedido na primeira sessão', () => {
    const decision = decideReview(withSession(EMPTY_REVIEW_STATE), 'fifth_item', NOW);

    expect(decision.type).toBe('defer');
    if (decision.type === 'defer') {
      expect(decision.state.pendingMoment).toBe('fifth_item');
      expect(decision.state.lastPromptAt).toBeNull();
    }
  });

  it('não empilha outro pedido enquanto o primeiro está adiado', () => {
    const deferred = decideReview(withSession(EMPTY_REVIEW_STATE), 'fifth_item', NOW);
    expect(deferred.type).toBe('defer');
    if (deferred.type !== 'defer') return;

    expect(decideReview(deferred.state, 'bibi_found', NOW).type).toBe('ignore');
  });

  it('pede avaliação a partir da segunda sessão', () => {
    const state = withSession(withSession(EMPTY_REVIEW_STATE));
    const decision = decideReview(state, 'invite_accepted', NOW);

    expect(decision.type).toBe('prompt');
    if (decision.type === 'prompt') {
      expect(decision.state.lastPromptAt).toBe(NOW);
      expect(decision.state.pendingMoment).toBeNull();
    }
  });

  it('respeita o intervalo de 90 dias', () => {
    const asked = {
      ...withSession(withSession(EMPTY_REVIEW_STATE)),
      lastPromptAt: NOW - REVIEW_INTERVAL_MS + 1,
    };

    expect(decideReview(asked, 'bibi_found', NOW).type).toBe('ignore');
    expect(
      decideReview({ ...asked, lastPromptAt: NOW - REVIEW_INTERVAL_MS }, 'bibi_found', NOW).type,
    ).toBe('prompt');
  });

  it('marca a quinta criação de item', () => {
    const before = { ...EMPTY_REVIEW_STATE, itemsCreated: REVIEW_ITEM_THRESHOLD - 1 };
    const crossed = withCreatedItems(before, 1);
    const later = withCreatedItems(crossed.state, 1);

    expect(crossed.crossedFifth).toBe(true);
    expect(crossed.state.itemsCreated).toBe(REVIEW_ITEM_THRESHOLD);
    expect(later.crossedFifth).toBe(false);
  });

  it('conta um lote de fotos que atravessa o quinto item', () => {
    const created = withCreatedItems({ ...EMPTY_REVIEW_STATE, itemsCreated: 3 }, 3);
    expect(created.crossedFifth).toBe(true);
    expect(created.state.itemsCreated).toBe(6);
  });
});
