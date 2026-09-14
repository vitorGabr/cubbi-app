/**
 * Gera os PNGs usados pela navegação nativa do iOS (tab bar e botões do header).
 *
 * `NativeTabs` e `Stack.Toolbar` só aceitam imagens, não componentes SVG. Para manter os mesmos
 * ícones do Lucide usados no restante do app, rasterizamos os traços em @1x/@2x/@3x como imagens
 * "template" (preto sobre transparente): o iOS aplica a cor do tema na hora de desenhar.
 *
 * Uso: bun run icons:native
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { plugin } from 'bun';
import sharp from 'sharp';

// Os ícones do lucide-react-native importam o react-native-svg, que não roda fora do Metro. Só
// precisamos dos dados do ícone, então o módulo vira um objeto vazio.
plugin({
  name: 'stub-react-native-svg',
  setup(build) {
    build.module('react-native-svg', () => ({ exports: {}, loader: 'object' }));
  },
});

type IconNode = [tag: string, attributes: Record<string, string | number>][];

type LucideIconSpec = {
  output: string;
  lucide: string;
  strokeWidth: number;
};

const ROOT = join(import.meta.dir, '..', 'assets');
const OUTPUT_DIR = join(ROOT, 'native-icons');
const SCALES = [1, 2, 3] as const;
const LUCIDE_SIZE = 24;
const ADD_TAB_SIZE = 28;

// A aba selecionada usa traço mais grosso, igual à tab bar customizada do Android.
const LUCIDE_ICONS: LucideIconSpec[] = [
  { output: 'house', lucide: 'house', strokeWidth: 2 },
  { output: 'house-selected', lucide: 'house', strokeWidth: 2.4 },
  { output: 'ellipsis', lucide: 'ellipsis', strokeWidth: 2 },
  { output: 'ellipsis-selected', lucide: 'ellipsis', strokeWidth: 2.4 },
  { output: 'ellipsis-vertical', lucide: 'ellipsis-vertical', strokeWidth: 2 },
  { output: 'settings', lucide: 'settings', strokeWidth: 2 },
  { output: 'x', lucide: 'x', strokeWidth: 2 },
  { output: 'chevron-left', lucide: 'chevron-left', strokeWidth: 2 },
];

mkdirSync(OUTPUT_DIR, { recursive: true });

function outputPath(name: string, scale: number): string {
  return join(OUTPUT_DIR, scale === 1 ? `${name}.png` : `${name}@${scale}x.png`);
}

async function loadIconNode(name: string): Promise<IconNode> {
  const { default: Icon } = await import(`lucide-react-native/icons/${name}`);
  // `createLucideIcon` devolve um forwardRef que só repassa os dados para o componente <Icon />.
  const element = Icon.render({}, null) as { props: { icon: { node: IconNode } } };
  return element.props.icon.node;
}

function toKebabCase(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function toSvg(node: IconNode, strokeWidth: number, pixels: number): string {
  const children = node
    .map(([tag, attributes]) => {
      const attrs = Object.entries(attributes)
        .filter(([key]) => key !== 'key')
        .map(([key, value]) => `${toKebabCase(key)}="${value}"`)
        .join(' ');
      return `<${tag} ${attrs}/>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="0 0 ${LUCIDE_SIZE} ${LUCIDE_SIZE}" fill="none" stroke="#000000" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${children}</svg>`;
}

await Promise.all(
  LUCIDE_ICONS.map(async ({ output, lucide, strokeWidth }) => {
    const node = await loadIconNode(lucide);
    await Promise.all(
      SCALES.map((scale) =>
        sharp(Buffer.from(toSvg(node, strokeWidth, LUCIDE_SIZE * scale)))
          .png()
          .toFile(outputPath(output, scale)),
      ),
    );
    console.log(`✓ ${output}`);
  }),
);

// A aba "Adicionar" mantém o ícone 3D colorido, renderizado como imagem original (sem tint).
await Promise.all(
  SCALES.map((scale) =>
    sharp(join(ROOT, 'icons-3d', '256', 'adicionar.webp'))
      .resize(ADD_TAB_SIZE * scale, ADD_TAB_SIZE * scale, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toFile(outputPath('add-tab', scale)),
  ),
);
console.log('✓ add-tab');
