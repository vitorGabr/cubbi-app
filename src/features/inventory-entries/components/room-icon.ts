import type { AppIconName } from '@/shared/components/ui/app-icon';

const roomIconsByKeyword: [RegExp, AppIconName][] = [
  [/quarto|dormit|cama|suite|suíte/i, 'bed'],
  [/cozinha|copa|despensa/i, 'pan'],
  [/sala|estar|living|tv/i, 'sofa'],
  [/banheiro|lavabo|banho/i, 'drop'],
  [/escrit|office|estudo|home ?office/i, 'desk'],
  [/garagem|dep[oó]sito|s[oó]t[ãa]o|closet|arm[aá]rio/i, 'inventory'],
  [/casa|apartamento|ap\b/i, 'home'],
];

/** Escolhe o ícone do cômodo pelo nome, como na grade de cômodos dos mockups. */
export function roomIconFor(title: string): AppIconName {
  return roomIconsByKeyword.find(([pattern]) => pattern.test(title))?.[1] ?? 'location';
}

/** Inclinação alternada dos ladrilhos de ícone (−4°, 3°, −3°, 4°). */
export function roomTiltFor(index: number): string {
  return ['-rotate-4', 'rotate-3', '-rotate-3', 'rotate-4'][index % 4] ?? '';
}
