import { describe, expect, it } from 'bun:test';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';

describe('node query keys', () => {
  it('trata a raiz (inventários) como uma lista distinta dos filhos de um node', () => {
    expect(nodeListKey(null)).toEqual(nodeKeys.roots());
    expect(nodeListKey('node-1')).toEqual(nodeKeys.children('node-1'));
    expect(nodeListKey(null)).not.toEqual(nodeListKey('node-1'));
  });

  it('aninha filhos e fotos sob o detalhe, para removê-los junto com o node', () => {
    expect(nodeKeys.children('node-1').slice(0, 3)).toEqual([...nodeKeys.detail('node-1')]);
    expect(nodeKeys.images('node-1').slice(0, 3)).toEqual([...nodeKeys.detail('node-1')]);
  });

  it('agrupa buscas por inventário e termo sob um prefixo invalidável de uma vez', () => {
    expect(nodeKeys.search('inventory-1', 'óculos')).toEqual([
      'nodes',
      'search',
      'inventory-1',
      'óculos',
    ]);
    expect(nodeKeys.search('inventory-1', 'chave').slice(0, 2)).toEqual([...nodeKeys.searches()]);
  });

  it('separa a árvore recursiva das listas de filhos diretos', () => {
    expect(nodeKeys.tree('inventory-1')).toEqual(['nodes', 'tree', 'inventory-1']);
    expect(nodeKeys.tree('inventory-1')).not.toEqual(nodeKeys.children('inventory-1'));
  });

  it('permite invalidar todos os caminhos afetados por mover ou renomear um node', () => {
    expect(nodeKeys.path('node-a')).toEqual(['nodes', 'path', 'node-a']);
    expect(nodeKeys.path('node-b').slice(0, -1)).toEqual([...nodeKeys.paths()]);
  });
});
