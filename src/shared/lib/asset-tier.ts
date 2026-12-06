export function pickAssetTier<Tier extends number>(
  tiers: readonly [Tier, ...Tier[]],
  requiredPixels: number,
): Tier {
  let chosen = tiers[0];
  for (const tier of tiers) {
    chosen = tier;
    if (tier >= requiredPixels) {
      break;
    }
  }
  return chosen;
}
