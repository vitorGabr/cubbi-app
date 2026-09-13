import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets');
const artwork = await sharp(join(ROOT, 'brand', 'app-icon-3d.png'))
  .trim()
  .toBuffer();
const glyph = readFileSync(join(ROOT, 'brand', 'app-glyph.svg'));
const out = (name: string) => join(ROOT, 'images', name);

const paddedIcon = await sharp(artwork)
  .resize(800, 800, { fit: 'contain', background: '#00000000' })
  .extend({ top: 112, bottom: 112, left: 112, right: 112, background: '#00000000' })
  .png()
  .toBuffer();

// iOS light: Apple exige ícone opaco, então usamos fundo branco neutro.
const icon = await sharp(paddedIcon).flatten({ background: '#FFFFFF' }).png().toBuffer();
await sharp(icon).toFile(out('icon.png'));

// iOS dark: fundo transparente, o sistema aplica o fundo escuro.
await sharp(paddedIcon).toFile(out('icon-dark.png'));

// iOS tinted: glifo em escala de cinza com alpha, o sistema aplica a cor.
await sharp(paddedIcon).grayscale().png().toFile(out('icon-tinted.png'));

// Marca sem moldura, mesma arte do splash.
const mark = await sharp(artwork)
  .resize(512, 512, { fit: 'contain', background: '#00000000' })
  .png()
  .toBuffer();
await sharp(mark).toFile(out('splash-icon.png'));

// Tiers usados dentro do app. WebP em duas resoluções para que o expo-image,
// que decodifica assets locais no tamanho intrínseco do arquivo, nunca aloque
// um bitmap de 512×512 (1 MB) para um logo de 40 dp.
for (const tier of [128, 512] as const) {
  await sharp(icon)
    .resize(tier, tier)
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(out(`app-icon-tile-${tier}.webp`));

  await sharp(mark)
    .resize(tier, tier)
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(out(`app-icon-mark-${tier}.webp`));
}

await sharp(artwork)
  .resize(600, 600, { fit: 'contain', background: '#00000000' })
  .extend({ top: 212, bottom: 212, left: 212, right: 212, background: '#00000000' })
  .png()
  .toFile(out('android-icon-foreground.png'));

await sharp(glyph).png().toFile(out('android-icon-monochrome.png'));

await sharp(paddedIcon).resize(96, 96).png().toFile(out('favicon.png'));
console.log('assets de marca gerados em assets/images');
