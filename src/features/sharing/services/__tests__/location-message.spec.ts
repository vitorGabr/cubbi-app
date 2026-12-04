import { describe, expect, it } from 'bun:test';

import { locationMessage } from '@/features/sharing/services/location-message';

describe('locationMessage', () => {
  it('states the place and signs the message', () => {
    expect(
      locationMessage({ title: 'Furadeira', place: 'Armário · Garagem', photoUrl: null }),
    ).toBe(
      'Furadeira está em Armário · Garagem.\nEnviado pelo cubbi\nBaixe o Cubbi: https://cubbi.site?ref=share',
    );
  });

  it('adds the photo link before the signature', () => {
    const lines = locationMessage({
      title: 'Furadeira',
      place: 'Garagem',
      photoUrl: 'https://example.com/photo.jpg',
    }).split('\n');

    expect(lines).toEqual([
      'Furadeira está em Garagem.',
      'Foto: https://example.com/photo.jpg',
      'Enviado pelo cubbi',
      'Baixe o Cubbi: https://cubbi.site?ref=share',
    ]);
  });

  it('explains when the item has no place', () => {
    expect(locationMessage({ title: 'Furadeira', place: '', photoUrl: null })).toContain(
      'ainda não tem um lugar definido',
    );
  });
});
