import { describe, expect, it } from 'bun:test';

import { resolveEntryImageMimeType } from './entry-image-file';

describe('resolveEntryImageMimeType', () => {
  it('preserva MIME types aceitos pela API', () => {
    expect(resolveEntryImageMimeType('image/webp', 'file:///foto.bin')).toBe('image/webp');
    expect(resolveEntryImageMimeType('image/jpg', 'file:///foto.bin')).toBe('image/jpeg');
  });

  it('infere o formato pela extensão quando o dispositivo não informa o MIME type', () => {
    expect(resolveEntryImageMimeType(undefined, 'file:///camera/Foto.JPEG?edited=1')).toBe(
      'image/jpeg',
    );
  });

  it('rejeita formatos que o endpoint de upload não aceita', () => {
    expect(() => resolveEntryImageMimeType(undefined, 'file:///foto.gif')).toThrow(
      'Use uma imagem AVIF, JPEG, PNG ou WebP.',
    );
  });
});
