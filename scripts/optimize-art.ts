import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..', 'assets', 'art');
const VARIANTS = [128, 256, 512, 768] as const;
const WEBP_QUALITY = 82;
const FRAMES = ['shared', 'trimmed'] as const;

type Frame = (typeof FRAMES)[number];

type Box = { left: number; top: number; width: number; height: number };

const [group, frame, ...files] = process.argv.slice(2);

if (!group || !isFrame(frame) || files.length === 0) {
  console.error('Uso: bun run art:optimize <grupo> <shared|trimmed> <arquivo.png> [...outros]');
  process.exit(1);
}

const inputs = files.map((file) => resolve(file));
const missing = inputs.filter((file) => !existsSync(file));
if (missing.length > 0) {
  console.error(`Arquivo não encontrado:\n${missing.join('\n')}`);
  process.exit(1);
}

const boxes = await Promise.all(inputs.map(contentBox));
const sharedBox = squareAround(unionOf(boxes));

await Promise.all(
  inputs.map(async (file, index) => {
    const box = frame === 'shared' ? sharedBox : boxes[index];
    const name = artName(file);
    await Promise.all(VARIANTS.map((size) => writeVariant(file, box, name, size)));
    console.log(`✓ ${group}/${name}`);
  }),
);
console.log(`${inputs.length} arte(s) × ${VARIANTS.length} variantes em assets/art/${group}`);

function isFrame(value: string | undefined): value is Frame {
  return (FRAMES as readonly (string | undefined)[]).includes(value);
}

function artName(file: string): string {
  return basename(file, extname(file)).replace(/^\d+-/, '');
}

async function contentBox(file: string): Promise<Box> {
  const { info } = await sharp(file).trim({ threshold: 4 }).toBuffer({ resolveWithObject: true });
  return {
    left: -(info.trimOffsetLeft ?? 0),
    top: -(info.trimOffsetTop ?? 0),
    width: info.width,
    height: info.height,
  };
}

function unionOf(list: Box[]): Box {
  const left = Math.min(...list.map((box) => box.left));
  const top = Math.min(...list.map((box) => box.top));
  const right = Math.max(...list.map((box) => box.left + box.width));
  const bottom = Math.max(...list.map((box) => box.top + box.height));
  return { left, top, width: right - left, height: bottom - top };
}

function squareAround(box: Box): Box {
  const side = Math.max(box.width, box.height);
  return {
    left: Math.round(box.left - (side - box.width) / 2),
    top: Math.round(box.top - (side - box.height) / 2),
    width: side,
    height: side,
  };
}

async function writeVariant(file: string, box: Box, name: string, size: number): Promise<void> {
  const directory = join(ROOT, group, String(size));
  await mkdir(directory, { recursive: true });
  const source = sharp(file);
  const { width = 0, height = 0 } = await source.metadata();
  const padLeft = Math.max(0, -box.left);
  const padTop = Math.max(0, -box.top);
  const padRight = Math.max(0, box.left + box.width - width);
  const padBottom = Math.max(0, box.top + box.height - height);
  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

  const framed = await source
    .extend({
      left: padLeft,
      top: padTop,
      right: padRight,
      bottom: padBottom,
      background: transparent,
    })
    .extract({
      left: box.left + padLeft,
      top: box.top + padTop,
      width: box.width,
      height: box.height,
    })
    .png()
    .toBuffer();

  await sharp(framed)
    .resize(size, size, { fit: 'inside', withoutEnlargement: false })
    .webp({ quality: WEBP_QUALITY, alphaQuality: 90, effort: 6 })
    .toFile(join(directory, `${name}.webp`));
}
