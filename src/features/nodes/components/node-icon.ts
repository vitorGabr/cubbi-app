import type { NodeMetadata } from '@/features/nodes/types/node.types';
import { isAppIconName, type AppIconName } from '@/shared/components/ui/app-icon';

const iconsByKeyword: [RegExp, AppIconName][] = [
  [/quarto|dormit|cama|suite|suíte/i, 'bed'],
  [/cozinha|copa|despensa/i, 'pan'],
  [/sala|estar|living|tv/i, 'sofa'],
  [/banheiro|lavabo|banho/i, 'drop'],
  [/escrit|office|estudo|home ?office/i, 'desk'],
  [/garagem|dep[oó]sito|s[oó]t[ãa]o|closet|arm[aá]rio/i, 'inventory'],
  [/casa|apartamento|ap\b/i, 'home'],
];

/**
 * Como não existe mais `kind`, o ícone sai de `metadata.icon` quando a API
 * define um valor conhecido; senão é adivinhado pelo título (quarto, cozinha…)
 * e, no fim, cai em pasta ou item conforme o node guarde algo ou não.
 */
export function nodeIconFor(
  title: string,
  metadata?: NodeMetadata,
  childrenCount = 0,
): AppIconName {
  if (isAppIconName(metadata?.icon)) {
    return metadata.icon;
  }

  const guessed = iconsByKeyword.find(([pattern]) => pattern.test(title))?.[1];

  return guessed ?? (childrenCount > 0 ? 'folder' : 'item');
}

/** Inclinação alternada dos ladrilhos de ícone (−4°, 3°, −3°, 4°). */
export function nodeTiltFor(index: number): string {
  return ['-rotate-4', 'rotate-3', '-rotate-3', 'rotate-4'][index % 4] ?? '';
}

/** Rótulo de apoio quando o node não tem descrição. */
export function nodeContentsLabel(childrenCount: number): string {
  if (childrenCount === 0) {
    return 'Nada guardado dentro';
  }

  return childrenCount === 1 ? '1 item guardado' : `${childrenCount} itens guardados`;
}
