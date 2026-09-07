/**
 * Gera as variantes otimizadas dos ícones 3D a partir dos originais em
 * `assets/icons-3d/source/*.webp` (1254px). Cada ícone vira `256/<nome>.webp`
 * (listas, cards, sheets) e `768/<nome>.webp` (heros: onboarding, detalhe,
 * estados vazios). Rode `bun run icons:optimize` ao adicionar um ícone novo e
 * registre a chave em `src/shared/components/ui/icon-3d/icon-3d.registry.ts`.
 */
import { readdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets', 'icons-3d');
const SOURCE_DIR = join(ROOT, 'source');
const VARIANTS = [256, 768] as const;
const WEBP_QUALITY = 82;

const sources = readdirSync(SOURCE_DIR).filter((file) => extname(file) === '.webp');

for (const file of sources) {
  const name = basename(file, '.webp');
  for (const size of VARIANTS) {
    const output = join(ROOT, String(size), `${name}.webp`);
    await sharp(join(SOURCE_DIR, file))
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: WEBP_QUALITY, alphaQuality: 90, effort: 6 })
      .toFile(output);
  }
  console.log(`✓ ${name}`);
}
console.log(`${sources.length} ícones × ${VARIANTS.length} variantes`);
