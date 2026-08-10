import type { InventoryEntryMetadata } from '@/features/inventory-entries/types/inventory-entry.types';
import { isAppIconName, type AppIconName } from '@/shared/components/ui/app-icon';

const roomIconsByKeyword: [RegExp, AppIconName][] = [
  [/quarto|dormit|cama|suite|suíte/i, 'bed'],
  [/cozinha|copa|despensa/i, 'pan'],
  [/sala|estar|living|tv/i, 'sofa'],
  [/banheiro|lavabo|banho/i, 'drop'],
  [/escrit|office|estudo|home ?office/i, 'desk'],
  [/garagem|dep[oó]sito|s[oó]t[ãa]o|closet|arm[aá]rio/i, 'inventory'],
  [/casa|apartamento|ap\b/i, 'home'],
];

/**
 * Usa `metadata.icon` quando a API define um ícone conhecido; senão adivinha
 * pelo nome, como na grade de cômodos dos mockups.
 */
export function roomIconFor(title: string, metadata?: InventoryEntryMetadata): AppIconName {
  if (isAppIconName(metadata?.icon)) {
    return metadata.icon;
  }

  return roomIconsByKeyword.find(([pattern]) => pattern.test(title))?.[1] ?? 'location';
}

/** Inclinação alternada dos ladrilhos de ícone (−4°, 3°, −3°, 4°). */
export function roomTiltFor(index: number): string {
  return ['-rotate-4', 'rotate-3', '-rotate-3', 'rotate-4'][index % 4] ?? '';
}
