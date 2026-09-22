import { describe, expect, it } from 'bun:test';

import { i18n } from '@/shared/i18n/i18n';
import { APP_LOCALES } from '@/shared/i18n/locale';
import { namespaces, resources } from '@/shared/i18n/locales';

type Tree = { [key: string]: string | string[] | Tree };

function leaves(tree: Tree, prefix = ''): Array<[string, string | string[]]> {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' && !Array.isArray(value)
      ? leaves(value, path)
      : [[path, value]];
  });
}

function placeholders(value: string | string[]): string[] {
  const text = Array.isArray(value) ? value.join(' ') : value;
  return [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1] ?? '').toSorted();
}

describe('message catalogs', () => {
  for (const namespace of namespaces) {
    const reference = leaves(resources['pt-BR'][namespace] as Tree);

    for (const locale of APP_LOCALES) {
      const translated = leaves(resources[locale][namespace] as Tree);

      it(`${locale}/${namespace} has exactly the same keys as pt-BR`, () => {
        expect(translated.map(([path]) => path)).toEqual(reference.map(([path]) => path));
      });

      it(`${locale}/${namespace} has no empty strings`, () => {
        const empty = translated
          .filter(([, value]) => [value].flat().some((text) => text.trim() === ''))
          .map(([path]) => path);
        expect(empty).toEqual([]);
      });

      it(`${locale}/${namespace} uses the same placeholders as pt-BR`, () => {
        const mismatched = translated
          .filter(([path, value], index) => {
            const [, original] = reference[index] ?? ['', ''];
            return path && placeholders(value).join(',') !== placeholders(original).join(',');
          })
          .map(([path]) => path);
        expect(mismatched).toEqual([]);
      });
    }
  }

  it('starts in pt-BR and falls back to it', () => {
    expect(i18n.language).toBe('pt-BR');
    expect(i18n.options.fallbackLng).toEqual(['pt-BR']);
  });
});
