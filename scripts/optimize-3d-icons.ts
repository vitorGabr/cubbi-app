import { readdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets', 'icons-3d');
const SOURCE_DIR = join(ROOT, 'source');
const VARIANTS = [256, 768] as const;
const WEBP_QUALITY = 82;

const sources = readdirSync(SOURCE_DIR).filter((file) => extname(file) === '.webp');

await Promise.all(
  sources.map(async (file) => {
    const name = basename(file, '.webp');
    await Promise.all(
      VARIANTS.map((size) => {
        const output = join(ROOT, String(size), `${name}.webp`);
        return sharp(join(SOURCE_DIR, file))
          .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .webp({ quality: WEBP_QUALITY, alphaQuality: 90, effort: 6 })
          .toFile(output);
      }),
    );
    console.log(`✓ ${name}`);
  }),
);
console.log(`${sources.length} ícones × ${VARIANTS.length} variantes`);
