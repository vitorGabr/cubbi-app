import { describe, expect, it } from 'bun:test';

import { resolveNodeImageMimeType } from '@/features/nodes/services/node-image-file';

describe('resolveNodeImageMimeType', () => {
  it('preserva MIME types aceitos pela API', () => {
    expect(resolveNodeImageMimeType('image/webp', 'file:///foto.bin')).toBe('image/webp');
    expect(resolveNodeImageMimeType('image/jpg', 'file:///foto.bin')).toBe('image/jpeg');
  });

  it('infere o formato pela extensão quando o dispositivo não informa o MIME type', () => {
    expect(resolveNodeImageMimeType(undefined, 'file:///camera/Foto.JPEG?edited=1')).toBe(
      'image/jpeg',
    );
  });

  it('rejeita formatos que o endpoint de upload não aceita', () => {
    expect(() => resolveNodeImageMimeType(undefined, 'file:///foto.gif')).toThrow(
      'Use uma imagem AVIF, JPEG, PNG ou WebP.',
    );
  });
});
