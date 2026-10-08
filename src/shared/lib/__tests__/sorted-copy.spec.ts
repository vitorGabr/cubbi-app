import { describe, expect, it } from 'bun:test';

import { sortedCopy } from '@/shared/lib/sorted-copy';

describe('sortedCopy', () => {
  it('sorts without touching the original array', () => {
    const original = [3, 1, 2];

    expect(sortedCopy(original, (left, right) => left - right)).toEqual([1, 2, 3]);
    expect(original).toEqual([3, 1, 2]);
  });

  it('falls back to the default string order', () => {
    expect(sortedCopy(['b', 'c', 'a'])).toEqual(['a', 'b', 'c']);
  });
});
