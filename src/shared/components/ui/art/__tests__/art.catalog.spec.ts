import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { ART_GROUPS, ART_VARIANTS, artVariantFor } from '@/shared/components/ui/art/art.catalog';

const ASSETS_DIR = join(import.meta.dir, '..', '..', '..', '..', '..', '..', 'assets', 'art');

describe('art catalog', () => {
  it('has every variant of every registered art on disk', () => {
    for (const [group, names] of Object.entries(ART_GROUPS)) {
      for (const name of names) {
        for (const variant of ART_VARIANTS) {
          expect(existsSync(join(ASSETS_DIR, group, String(variant), `${name}.webp`))).toBe(true);
        }
      }
    }
  });

  it('picks the smallest variant that covers the rendered pixels', () => {
    expect(artVariantFor(40, 3)).toBe(128);
    expect(artVariantFor(64, 3)).toBe(256);
    expect(artVariantFor(160, 3)).toBe(512);
    expect(artVariantFor(200, 3)).toBe(768);
  });

  it('falls back to the largest variant for oversized art', () => {
    expect(artVariantFor(400, 3)).toBe(768);
  });
});
