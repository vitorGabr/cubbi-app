import { describe, expect, it } from 'bun:test';

import {
  blankDraft,
  draftDetails,
  itemsToSave,
  remainingNodeSlots,
  selectAll,
  toDrafts,
  updateDraft,
} from '@/features/photo-catalog/services/photo-review';

const drill = { title: 'Furadeira', quantity: 1, brand: 'Bosch', color: 'Azul' };
const tape = { title: 'Trena', quantity: 2, brand: null, color: null };

describe('photo review', () => {
  it('starts every suggestion selected with its own key and a matching icon', () => {
    const drafts = toDrafts([drill, tape]);

    expect(drafts.every((draft) => draft.selected)).toBe(true);
    expect(new Set(drafts.map((draft) => draft.key)).size).toBe(2);
    expect(drafts[0]?.icon).toBe('caixa-de-ferramentas');
  });

  it('changes only the draft it targets', () => {
    const [first, second] = toDrafts([drill, tape]);
    const drafts = updateDraft([first!, second!], second!.key, { quantity: 5 });

    expect(drafts.map((draft) => draft.quantity)).toEqual([1, 5]);
  });

  it('picks a new icon when the name changes', () => {
    const [first] = toDrafts([tape]);
    const [renamed] = updateDraft([first!], first!.key, { title: 'Pilha AA' });

    expect(renamed?.icon).toBe('pilhas');
  });

  it('selects or clears every draft at once', () => {
    const drafts = toDrafts([drill, tape]);

    expect(selectAll(drafts, false).some((draft) => draft.selected)).toBe(false);
    expect(selectAll(selectAll(drafts, false), true).every((draft) => draft.selected)).toBe(true);
  });

  it('saves only selected items with a title, trimmed, without the fallback icon', () => {
    const [first, second] = toDrafts([drill, tape]);
    const extra = { ...blankDraft(), title: '  Martelo ', brand: '  ', color: ' Preto ' };
    const empty = blankDraft();

    const items = itemsToSave([first!, { ...second!, selected: false }, extra, empty]);

    expect(items).toEqual([
      { ...drill, icon: 'caixa-de-ferramentas' },
      { title: 'Martelo', quantity: 1, brand: null, color: 'Preto', icon: null },
    ]);
  });

  it('lists brand and color when present', () => {
    expect(draftDetails(drill)).toEqual(['Bosch', 'Azul']);
    expect(draftDetails(tape)).toEqual([]);
  });

  it('counts the nodes the plan still allows', () => {
    expect(remainingNodeSlots({ nodes: 100 }, { nodes: 95 })).toBe(5);
    expect(remainingNodeSlots({ nodes: 100 }, { nodes: 120 })).toBe(0);
    expect(remainingNodeSlots(undefined, { nodes: 1 })).toBeUndefined();
  });
});
