import { describe, expect, it } from 'bun:test';

import { photoStartOf } from '@/features/nodes/services/photo-start';

describe('início do cadastro por foto', () => {
  it('aceita câmera e galeria vindas da rota', () => {
    expect(photoStartOf('camera')).toBe('camera');
    expect(photoStartOf('gallery')).toBe('gallery');
  });

  it('ignora valores ausentes ou desconhecidos', () => {
    expect(photoStartOf(undefined)).toBeUndefined();
    expect(photoStartOf('scanner')).toBeUndefined();
    expect(photoStartOf(['camera'])).toBeUndefined();
  });
});
