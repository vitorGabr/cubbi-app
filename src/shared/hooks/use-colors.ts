import { useMemo } from 'react';
import { useCSSVariable } from 'uniwind';

import {
  type ColorName,
  colorVariables,
  type TintName,
  tintVariables,
} from '@/shared/design/theme';

export type Colors = Record<ColorName, string>;
export type Tints = Record<TintName, string>;

const colorNames = Object.keys(colorVariables) as ColorName[];
const colorVarNames = colorNames.map((name) => colorVariables[name]);

const tintNames = Object.keys(tintVariables) as TintName[];
const tintVarNames = tintNames.map((name) => tintVariables[name]);

function toRecord<Name extends string>(
  names: Name[],
  values: Array<string | number | undefined>,
): Record<Name, string> {
  const record = {} as Record<Name, string>;
  names.forEach((name, index) => {
    record[name] = String(values[index] ?? '');
  });
  return record;
}

/**
 * Resolves every semantic color for the active theme. Re-renders when the
 * theme changes, so values can be passed to props that only accept raw colors
 * (icons, spinners, gradients, native pickers, etc.).
 */
export function useColors(): Colors {
  const values = useCSSVariable(colorVarNames);
  return useMemo(() => toRecord(colorNames, values), [values]);
}

export function useTints(): Tints {
  const values = useCSSVariable(tintVarNames);
  return useMemo(() => toRecord(tintNames, values), [values]);
}

/** Resolves a single semantic color for the active theme. */
export function useColor(name: ColorName): string {
  const value = useCSSVariable(colorVariables[name]);
  return String(value ?? '');
}

/** Brand gradient stops for the active theme, stable across renders. */
export function usePrimaryGradient(): readonly [string, string] {
  const [from, to] = useCSSVariable([
    colorVariables.primaryGradientFrom,
    colorVariables.primaryGradientTo,
  ]);
  return useMemo(() => [String(from ?? ''), String(to ?? '')] as const, [from, to]);
}
