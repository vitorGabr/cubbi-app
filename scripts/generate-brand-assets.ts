import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets');
const brand = (...parts: string[]) => join(ROOT, 'brand', ...parts);
const out = (name: string) => join(ROOT, 'images', name);

// A marca (a silhueta arredondada com o pin coral) vem do Claude Design em
// `assets/brand/v2/`; veja o README de lá.
const v2Icon = brand('v2', 'app-icon-green.png');
const v2LightIcon = brand('v2', 'app-icon.png');
if (!existsSync(v2Icon)) {
  throw new Error(`Fonte da marca não encontrada: ${v2Icon} (veja assets/brand/v2/README.md)`);
}

const artwork = await sharp(v2Icon).trim().toBuffer();

// A versão clara é a que vai sobre o verde da marca: ícone do app (iOS,
// Android, favicon) e splash. Em fundo claro — o cabeçalho da Home — vale a verde.
const lightArtwork = existsSync(v2LightIcon) ? await sharp(v2LightIcon).trim().toBuffer() : artwork;

// Fundo do ícone: o gradiente da marca (160deg, #0E6157 → #02322D), o mesmo do
// splash. Sem cantos arredondados: iOS e o ícone adaptativo do Android aplicam
// a própria máscara.
const ICON_SIZE = 1024;
const gradientTile = Buffer.from(
  `<svg width="${ICON_SIZE}" height="${ICON_SIZE}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0.34" y2="0.94">
        <stop offset="0" stop-color="#0E6157" />
        <stop offset="1" stop-color="#02322D" />
      </linearGradient>
    </defs>
    <rect width="${ICON_SIZE}" height="${ICON_SIZE}" fill="url(#g)" />
  </svg>`,
);

/**
 * Glifo monocromático (ícone adaptativo do Android e ícone de notificação).
 * O sistema pinta o alpha de uma cor só, então recortamos o visor creme — e o
 * miolo do pin — da silhueta para o desenho não virar um borrão sólido.
 */
async function monochromeFromArtwork(art: Buffer) {
  const { data, info } = await sharp(art).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const alpha = Buffer.alloc(info.width * info.height);
  for (let pixel = 0, i = 0; i < data.length; i += 4, pixel += 1) {
    const isCream = data[i] > 235 && data[i + 1] > 225 && data[i + 2] > 200;
    alpha[pixel] = isCream ? 0 : data[i + 3];
  }
  return sharp({
    create: { width: info.width, height: info.height, channels: 3, background: '#FFFFFF' },
  })
    .joinChannel(alpha, { raw: { width: info.width, height: info.height, channels: 1 } })
    .png()
    .toBuffer();
}

// Marca clara centralizada com folga de ~11% em cada lado.
const paddedIcon = await sharp(lightArtwork)
  .resize(800, 800, { fit: 'contain', background: '#00000000' })
  .extend({ top: 112, bottom: 112, left: 112, right: 112, background: '#00000000' })
  .png()
  .toBuffer();

// iOS light: marca clara sobre o gradiente da marca (a Apple exige ícone opaco).
const icon = await sharp(gradientTile)
  .composite([{ input: paddedIcon }])
  .png()
  .toBuffer();
await sharp(icon).toFile(out('icon.png'));

// iOS dark: fundo transparente, o sistema aplica o fundo escuro.
await sharp(paddedIcon).toFile(out('icon-dark.png'));

// iOS tinted: glifo em escala de cinza com alpha, o sistema aplica a cor.
await sharp(paddedIcon).grayscale().png().toFile(out('icon-tinted.png'));

// Marcas sem moldura: verde para fundo claro (Home, login), clara para o splash.
const square = (art: Buffer) =>
  sharp(art).resize(512, 512, { fit: 'contain', background: '#00000000' }).png().toBuffer();
const mark = await square(artwork);
const lightMark = await square(lightArtwork);
await sharp(lightMark).toFile(out('splash-icon.png'));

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

  await sharp(lightMark)
    .resize(tier, tier)
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(out(`app-icon-mark-light-${tier}.webp`));
}

// Android adaptativo: marca clara no foreground e o gradiente como background
// (`adaptiveIcon.backgroundImage` no app.config).
await sharp(lightArtwork)
  .resize(600, 600, { fit: 'contain', background: '#00000000' })
  .extend({ top: 212, bottom: 212, left: 212, right: 212, background: '#00000000' })
  .png()
  .toFile(out('android-icon-foreground.png'));
await sharp(gradientTile).png().toFile(out('android-icon-background.png'));

await sharp(await monochromeFromArtwork(artwork))
  .resize(600, 600, { fit: 'contain', background: '#00000000' })
  .extend({ top: 212, bottom: 212, left: 212, right: 212, background: '#00000000' })
  .png()
  .toFile(out('android-icon-monochrome.png'));

await sharp(icon).resize(96, 96).png().toFile(out('favicon.png'));
console.log('assets de marca gerados em assets/images (fonte: brand/v2)');
