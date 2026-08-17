import type { NodeListItem } from '@/features/nodes/types/node.types';

/** Node no topo da árvore não está guardado em lugar nenhum — é o que o aviso de "sem local" conta. */
export const noLocationLabel = 'Sem local';

/** Separador do caminho nos cards: "Quarto · Cômoda · 1ª gaveta". */
const locationSeparator = ' · ';

/**
 * Trava de segurança da subida: a árvore não deveria ter ciclo, mas um `parentId`
 * inconsistente vindo da API travaria a renderização da lista inteira.
 */
const maxDepth = 24;

type NodeAncestor = {
  title: string;
  parentId: string | null;
};

export type NodeIndex = ReadonlyMap<string, NodeAncestor>;

/**
 * Índice de ancestrais montado com as listas que a tela já tem em mãos. Existe para
 * escrever o caminho completo do item sem uma chamada de `/nodes/:id/path` por card:
 * `/nodes/recent` devolve a árvore inteira (com `parentId` de cada node), então o
 * caminho sai de uma varredura em memória.
 */
export function buildNodeIndex(...lists: (readonly NodeListItem[] | undefined)[]): NodeIndex {
  const index = new Map<string, NodeAncestor>();

  for (const list of lists) {
    for (const node of list ?? []) {
      index.set(node.id, { title: node.title, parentId: node.parentId });
    }
  }

  return index;
}

/**
 * Caminho do node, do ancestral mais alto até o pai direto. Devolve string vazia
 * quando o pai não está no índice — sem os títulos não há como afirmar onde o item
 * está, e inventar "Sem local" mentiria sobre um item que tem local sim.
 */
export function nodeLocationLabel(node: Pick<NodeListItem, 'parentId'>, index: NodeIndex): string {
  if (!node.parentId) {
    return noLocationLabel;
  }

  const titles: string[] = [];
  let currentId: string | null = node.parentId;

  for (let depth = 0; currentId && depth < maxDepth; depth += 1) {
    const ancestor = index.get(currentId);

    if (!ancestor) {
      break;
    }

    titles.unshift(ancestor.title);
    currentId = ancestor.parentId;
  }

  return titles.join(locationSeparator);
}
