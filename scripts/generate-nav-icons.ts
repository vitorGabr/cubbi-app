/**
 * Gera os ícones de navegação desenhados no Figma: as três abas, a engrenagem do
 * cabeçalho da home e a lupa da barra de busca.
 *
 * Uso: bun run icons:nav <pasta-com-os-png-originais>
 *
 * A arte original chega com muito espaço transparente e o desenho fora do centro,
 * então cada arquivo é recortado no bounding box do alpha e recentralizado num
 * quadrado com margem fixa. Assim o mesmo `size` renderiza todos os ícones com o
 * mesmo peso visual, sem margem negativa no TSX.
 *
 * Saídas:
 * - `assets/nav/<tier>/<nome>.webp` para a tab bar JS, o cabeçalho e a busca.
 * - `assets/native-icons/nav-*.png` (@1x/@2x/@3x) para o `NativeTabs` do iOS, que
 *   só aceita imagens.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets');
const NAV_DIR = join(ROOT, 'nav');
const NATIVE_DIR = join(ROOT, 'native-icons');

/** Dois tiers bastam: o maior uso é 36 dp, ou 108 px em telas @3x. */
const TIERS = [128, 256] as const;
const WEBP_QUALITY = 90;

const NATIVE_SCALES = [1, 2, 3] as const;
const NATIVE_TAB_SIZE = 28;

/** Fração do quadrado ocupada pelo maior lado do desenho. */
const CONTENT_RATIO = 0.64;
/** Alpha mínimo para um pixel contar como desenho (ignora o halo do anti-aliasing). */
const ALPHA_THRESHOLD = 8;

type NavIconSpec = {
  /** Nome do arquivo original, sem extensão. */
  source: string;
  /** Nome usado dentro do app. */
  output: string;
  /** Vira também PNG @1x/@2x/@3x para o `NativeTabs` do iOS. */
  nativeTab?: boolean;
};

const ICONS: NavIconSpec[] = [
  { source: 'nav-home', output: 'home', nativeTab: true },
  { source: 'nav-add', output: 'add', nativeTab: true },
  { source: 'nav-more', output: 'more', nativeTab: true },
  { source: 'ic-gear', output: 'gear' },
  { source: 'ic-search', output: 'search' },
];

const [sourceDir] = process.argv.slice(2);

if (!sourceDir) {
  console.error('Uso: bun run icons:nav <pasta-com-os-png-originais>');
  process.exit(1);
}

const inputDir = resolve(sourceDir);
const missing = ICONS.map(({ source }) => join(inputDir, `${source}.png`)).filter(
  (file) => !existsSync(file),
);

if (missing.length > 0) {
  console.error(`Arquivo não encontrado:\n${missing.join('\n')}`);
  process.exit(1);
}

for (const tier of TIERS) {
  mkdirSync(join(NAV_DIR, String(tier)), { recursive: true });
}
mkdirSync(NATIVE_DIR, { recursive: true });

/** Recorta o desenho e o recentraliza num quadrado transparente com margem fixa. */
async function normalize(file: string): Promise<Buffer> {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * channels + 3]! <= ALPHA_THRESHOLD) {
        continue;
      }
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < 0) {
    throw new Error(`Imagem sem pixels visíveis: ${file}`);
  }

  const contentWidth = maxX - minX + 1;
  const contentHeight = maxY - minY + 1;
  const side = Math.round(Math.max(contentWidth, contentHeight) / CONTENT_RATIO);
  const left = Math.round((side - contentWidth) / 2);
  const top = Math.round((side - contentHeight) / 2);

  return sharp(file)
    .extract({ left: minX, top: minY, width: contentWidth, height: contentHeight })
    .extend({
      left,
      top,
      right: side - contentWidth - left,
      bottom: side - contentHeight - top,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

function nativePath(name: string, scale: number): string {
  return join(NATIVE_DIR, scale === 1 ? `${name}.png` : `${name}@${scale}x.png`);
}

await Promise.all(
  ICONS.map(async ({ source, output, nativeTab }) => {
    const normalized = await normalize(join(inputDir, `${source}.png`));

    await Promise.all([
      ...TIERS.map((tier) =>
        sharp(normalized)
          .resize(tier, tier)
          .webp({ quality: WEBP_QUALITY, alphaQuality: 100, effort: 6 })
          .toFile(join(NAV_DIR, String(tier), `${output}.webp`)),
      ),
      ...(nativeTab
        ? NATIVE_SCALES.map((scale) =>
            sharp(normalized)
              .resize(NATIVE_TAB_SIZE * scale, NATIVE_TAB_SIZE * scale)
              .png()
              .toFile(nativePath(`nav-${output}`, scale)),
          )
        : []),
    ]);

    console.log(`✓ ${output}`);
  }),
);

console.log(`${ICONS.length} ícone(s) × ${TIERS.length} tiers`);
