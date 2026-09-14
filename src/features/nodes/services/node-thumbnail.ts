/**
 * A URL assinada muda a cada resposta, mas o caminho termina no id da imagem.
 * Usar esse id na chave faz a lista trocar a miniatura quando a capa do item muda.
 */
export function thumbnailCacheKey(thumbnailUrl: string): string {
  const path = thumbnailUrl.split(/[?#]/, 1)[0] ?? thumbnailUrl;

  return `thumb-${path.slice(path.lastIndexOf('/') + 1)}`;
}
