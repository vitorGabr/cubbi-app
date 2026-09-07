/**
 * Gera os assets de marca a partir da arte 3D em `assets/brand/app-icon-3d.png`:
 * ícone do app (iOS, opaco), foreground/monochrome do adaptive icon (Android),
 * ícone da splash e favicon. Rode `bun run brand:generate` ao mudar a arte.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets');
const artwork = await sharp(join(ROOT, 'brand', 'app-icon-3d.png'))
  .trim()
  .toBuffer();
const glyph = readFileSync(join(ROOT, 'brand', 'app-glyph.svg'));
const out = (name: string) => join(ROOT, 'images', name);

// iOS: quadrado 1024 sem transparência (a máscara arredondada é do sistema).
const paddedIcon = await sharp(artwork)
  .resize(800, 800, { fit: 'contain', background: '#00000000' })
  .extend({ top: 112, bottom: 112, left: 112, right: 112, background: '#00000000' })
  .png()
  .toBuffer();
// A composição precisa terminar antes de remover alpha, incluindo a margem adicionada.
const icon = await sharp(paddedIcon).flatten({ background: '#0E8A6F' }).png().toBuffer();
await sharp(icon).toFile(out('icon.png'));
// As telas usam um asset próprio, dimensionado para o maior tile em densidade 3x.
await sharp(icon).resize(512, 512).png().toFile(out('app-icon-3d-ui.png'));
// A arte cabe no círculo seguro central, inclusive nas máscaras circulares do launcher.
await sharp(artwork)
  .resize(600, 600, { fit: 'contain', background: '#00000000' })
  .extend({ top: 212, bottom: 212, left: 212, right: 212, background: '#00000000' })
  .png()
  .toFile(out('android-icon-foreground.png'));
// Notificações e ícones temáticos precisam do glifo plano, sem os volumes da arte 3D.
await sharp(glyph).png().toFile(out('android-icon-monochrome.png'));
// Splash (plugin expo-splash-screen desenha sobre `backgroundColor`).
await sharp(artwork)
  .resize(512, 512, { fit: 'contain', background: '#00000000' })
  .png()
  .toFile(out('splash-icon.png'));
await sharp(icon).resize(96, 96).png().toFile(out('favicon.png'));
console.log('assets de marca gerados em assets/images');
