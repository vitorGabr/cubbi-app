import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

type IllustrationGroup = {
  folder: string;
  output: string;
  tiers: readonly number[];
  trim: boolean;
};

type IllustrationSource = {
  group: keyof typeof GROUPS;
  file: string;
  name: string;
};

const ROOT = join(import.meta.dir, '..', 'assets');
const WEBP_QUALITY = 86;
const ALPHA_THRESHOLD = 8;
const TRIM_MARGIN_RATIO = 0.02;
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

const GROUPS = {
  bibi: { folder: '01 - Bibi', output: 'mascot/bibi', tiers: [192, 384, 768], trim: false },
  empty: {
    folder: '02 - Estados vazios',
    output: 'illustrations',
    tiers: [384, 768],
    trim: false,
  },
  rooms: { folder: '03 - Ambientes', output: 'rooms', tiers: [384, 768], trim: true },
} as const satisfies Record<string, IllustrationGroup>;

const SOURCES: IllustrationSource[] = [
  { group: 'bibi', file: '01-neutra.png', name: 'neutro' },
  { group: 'bibi', file: '02-oi.png', name: 'oi' },
  { group: 'bibi', file: '03-procurando.png', name: 'procurando' },
  { group: 'bibi', file: '04-comemorando.png', name: 'achou' },
  { group: 'bibi', file: '05-ouvindo.png', name: 'ouvindo' },
  { group: 'bibi', file: '06-surpresa.png', name: 'alerta' },
  { group: 'bibi', file: '07-piscando.png', name: 'piscando' },
  { group: 'empty', file: '01-caixa-vazia.png', name: 'caixa-vazia' },
  { group: 'empty', file: '02-nada-encontrado.png', name: 'nada-encontrado' },
  { group: 'empty', file: '03-sem-internet.png', name: 'sem-internet' },
  { group: 'rooms', file: '01-quarto.png', name: 'quarto' },
  { group: 'rooms', file: '02-cozinha.png', name: 'cozinha' },
  { group: 'rooms', file: '03-sala.png', name: 'sala' },
  { group: 'rooms', file: '04-garagem.png', name: 'garagem' },
  { group: 'rooms', file: '05-escritorio.png', name: 'escritorio' },
  { group: 'rooms', file: '06-closet.png', name: 'closet' },
  { group: 'rooms', file: '07-gaveta.png', name: 'gaveta' },
];

const [sourceDir] = process.argv.slice(2);

if (!sourceDir) {
  console.error('Uso: bun run illustrations:optimize <pasta-baixada-do-drive>');
  process.exit(1);
}

const inputDir = resolve(sourceDir);
const inputPath = ({ group, file }: IllustrationSource) =>
  join(inputDir, GROUPS[group].folder, file);
const missing = SOURCES.map(inputPath).filter((file) => !existsSync(file));

if (missing.length > 0) {
  console.error(`Arquivo não encontrado:\n${missing.join('\n')}`);
  process.exit(1);
}

for (const group of Object.values(GROUPS)) {
  for (const tier of group.tiers) {
    mkdirSync(join(ROOT, group.output, String(tier)), { recursive: true });
  }
}

async function visibleBounds(file: string) {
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
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < 0) {
    throw new Error(`Imagem sem pixels visíveis: ${file}`);
  }

  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function trimmed(file: string): Promise<Buffer> {
  const bounds = await visibleBounds(file);
  const margin = Math.round(Math.max(bounds.width, bounds.height) * TRIM_MARGIN_RATIO);

  return sharp(file)
    .ensureAlpha()
    .extract(bounds)
    .extend({ left: margin, top: margin, right: margin, bottom: margin, background: TRANSPARENT })
    .png()
    .toBuffer();
}

await Promise.all(
  SOURCES.map(async (source) => {
    const group: IllustrationGroup = GROUPS[source.group];
    const file = inputPath(source);
    const art = group.trim ? await trimmed(file) : file;

    await Promise.all(
      group.tiers.map((tier) =>
        sharp(art)
          .resize({
            width: tier,
            height: group.trim ? undefined : tier,
            fit: 'contain',
            background: TRANSPARENT,
          })
          .webp({ quality: WEBP_QUALITY, alphaQuality: 90, effort: 6 })
          .toFile(join(ROOT, group.output, String(tier), `${source.name}.webp`)),
      ),
    );

    console.log(`✓ ${group.output}/${source.name}`);
  }),
);

console.log(`${SOURCES.length} ilustração(ões) geradas`);
