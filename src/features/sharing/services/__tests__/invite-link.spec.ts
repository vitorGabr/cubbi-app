import { describe, expect, it } from 'bun:test';

import {
  inviteCodeFromInput,
  inviteCodeFromLink,
  inviteDisplayUrl,
  inviteHref,
  inviteRoute,
  normalizedInviteEmail,
} from '@/features/sharing/services/invite-link';

describe('código de convite', () => {
  it('aceita o código puro em qualquer caixa', () => {
    expect(inviteCodeFromInput(' souza-48k2 ')).toBe('SOUZA-48K2');
  });

  it('extrai o código do último trecho do link', () => {
    expect(inviteCodeFromInput('https://www.cubbi.site/c/souza-48k2')).toBe('SOUZA-48K2');
    expect(inviteCodeFromInput('https://www.cubbi.site/c/SOUZA-48K2/?utm=a#b')).toBe('SOUZA-48K2');
  });

  it('recusa entradas que não parecem um código', () => {
    expect(inviteCodeFromInput('')).toBeUndefined();
    expect(inviteCodeFromInput('abc')).toBeUndefined();
    expect(inviteCodeFromInput('com espaço')).toBeUndefined();
  });
});

describe('link de convite', () => {
  it('leva o link do site e do app para a tela do convite', () => {
    expect(inviteRoute('https://www.cubbi.site/c/souza-48k2')).toBe('/invites/SOUZA-48K2');
    expect(inviteRoute('https://cubbi.site/c/SOUZA-48K2/')).toBe('/invites/SOUZA-48K2');
    expect(inviteRoute('ondetaapp://c/SOUZA-48K2')).toBe('/invites/SOUZA-48K2');
    expect(inviteRoute('/c/SOUZA-48K2')).toBe('/invites/SOUZA-48K2');
  });

  it('ignora outros endereços', () => {
    expect(inviteRoute('https://www.cubbi.site/entrar')).toBeUndefined();
    expect(inviteRoute('https://outro.site/c/SOUZA-48K2')).toBeUndefined();
    expect(inviteRoute('/settings')).toBeUndefined();
  });

  it('extrai o código só de links de convite', () => {
    expect(inviteCodeFromLink('https://cubbi.site/c/souza-48k2')).toBe('SOUZA-48K2');
    expect(inviteCodeFromLink('https://www.cubbi.site/entrar')).toBeUndefined();
    expect(inviteCodeFromLink('SOUZA-48K2')).toBeUndefined();
  });

  it('monta a rota do convite a partir do código', () => {
    expect(inviteHref('SOUZA-48K2')).toBe('/invites/SOUZA-48K2');
  });

  it('mostra o link sem protocolo', () => {
    expect(inviteDisplayUrl('https://www.cubbi.site/c/SOUZA-48K2')).toBe('cubbi.site/c/SOUZA-48K2');
  });

  it('valida o e-mail do convidado', () => {
    expect(normalizedInviteEmail(' ana@email.com ')).toBe('ana@email.com');
    expect(normalizedInviteEmail('ana@')).toBeUndefined();
  });
});
