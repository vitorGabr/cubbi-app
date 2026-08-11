import type { AppIconName } from '@/shared/components/ui/app-icon';

/**
 * Ícone de apoio exibido só quando o node não tem foto. Como não existe mais
 * `kind`, "pasta" e "item" são leitura direta de `childrenCount`: o ícone
 * responde uma pergunta só — esse node guarda alguma coisa?
 *
 * De propósito ignora `metadata.icon` e não tenta adivinhar pelo título: o
 * palpite por palavra-chave dava ícones bonitos mas mentia sobre o conteúdo
 * (uma "Cozinha" cheia aparecia como panela, não como pasta).
 */
export function nodeIconFor(childrenCount: number): AppIconName {
  return childrenCount > 0 ? 'folder' : 'item';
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
