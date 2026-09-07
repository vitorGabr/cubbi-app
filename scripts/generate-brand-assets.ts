/**
 * Gera os assets de marca a partir de `assets/brand/*.svg`:
 * ícone do app (iOS, opaco), foreground/monochrome do adaptive icon (Android),
 * ícone da splash e favicon. Rode `bun run brand:generate` ao mudar o SVG.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets');
const icon = readFileSync(join(ROOT, 'brand', 'app-icon.svg'));
const glyph = readFileSync(join(ROOT, 'brand', 'app-glyph.svg'));
const out = (name: string) => join(ROOT, 'images', name);

// iOS: quadrado 1024 sem transparência (a máscara arredondada é do sistema).
await sharp(icon).png().toFile(out('icon.png'));
// Android adaptive: o glifo branco ocupa a zona segura central de 66% do canvas de 1024.
await sharp(glyph).png().toFile(out('android-icon-foreground.png'));
await sharp(glyph).png().toFile(out('android-icon-monochrome.png'));
// Splash (plugin expo-splash-screen desenha sobre `backgroundColor`).
await sharp(glyph).resize(512, 512).png().toFile(out('splash-icon.png'));
await sharp(icon).resize(96, 96).png().toFile(out('favicon.png'));
console.log('assets de marca gerados em assets/images');
