/**
 * Gera as variantes WebP (96, 256, 384 e 768 px) de um ou mais ícones 3D.
 *
 * Uso: bun run icons:optimize <arquivo.png|webp> [...outros]
 *
 * O nome do arquivo de entrada (sem extensão) vira o nome do ícone em
 * `assets/icons-3d/<tamanho>/<nome>.webp`. A arte original não é copiada
 * para o repositório.
 */
import { existsSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets', 'icons-3d');
const VARIANTS = [96, 256, 384, 768] as const;
const WEBP_QUALITY = 82;

const inputs = process.argv.slice(2).map((file) => resolve(file));

if (inputs.length === 0) {
  console.error('Uso: bun run icons:optimize <arquivo.png|webp> [...outros]');
  process.exit(1);
}

const missing = inputs.filter((file) => !existsSync(file));
if (missing.length > 0) {
  console.error(`Arquivo não encontrado:\n${missing.join('\n')}`);
  process.exit(1);
}

await Promise.all(
  inputs.map(async (file) => {
    const name = basename(file, extname(file));
    await Promise.all(
      VARIANTS.map((size) => {
        const output = join(ROOT, String(size), `${name}.webp`);
        return sharp(file)
          .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .webp({ quality: WEBP_QUALITY, alphaQuality: 90, effort: 6 })
          .toFile(output);
      }),
    );
    console.log(`✓ ${name}`);
  }),
);
console.log(`${inputs.length} ícone(s) × ${VARIANTS.length} variantes`);
