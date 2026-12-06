import { describe, expect, it } from 'bun:test';

import { pickAssetTier } from '@/shared/lib/asset-tier';

const TIERS = [192, 384, 768] as const;

describe('pickAssetTier', () => {
  it('picks the smallest tier that covers the required pixels', () => {
    expect(pickAssetTier(TIERS, 100)).toBe(192);
    expect(pickAssetTier(TIERS, 192)).toBe(192);
    expect(pickAssetTier(TIERS, 193)).toBe(384);
    expect(pickAssetTier(TIERS, 700)).toBe(768);
  });

  it('falls back to the largest tier when none is big enough', () => {
    expect(pickAssetTier(TIERS, 2000)).toBe(768);
  });

  it('works with a single tier', () => {
    expect(pickAssetTier([256] as const, 10)).toBe(256);
    expect(pickAssetTier([256] as const, 1000)).toBe(256);
  });
});
