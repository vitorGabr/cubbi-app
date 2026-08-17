import { describe, expect, it } from 'bun:test';

import { nodeKeys, nodeListKey } from '@/features/nodes/hooks/node.keys';

describe('node query keys', () => {
  it('trata o topo da árvore como uma lista distinta dos filhos de um node', () => {
    expect(nodeListKey(null)).toEqual(nodeKeys.roots());
    expect(nodeListKey('node-1')).toEqual(nodeKeys.children('node-1'));
    expect(nodeListKey(null)).not.toEqual(nodeListKey('node-1'));
  });

  it('aninha filhos e fotos sob o detalhe, para removê-los junto com o node', () => {
    expect(nodeKeys.children('node-1').slice(0, 3)).toEqual([...nodeKeys.detail('node-1')]);
    expect(nodeKeys.images('node-1').slice(0, 3)).toEqual([...nodeKeys.detail('node-1')]);
  });

  it('separa a busca global da busca presa a um local, mantendo o mesmo prefixo', () => {
    expect(nodeKeys.search('óculos')).toEqual(['nodes', 'search', 'all', 'óculos']);
    expect(nodeKeys.search('óculos', 'node-1')).toEqual(['nodes', 'search', 'node-1', 'óculos']);
    expect(nodeKeys.search('óculos')).not.toEqual(nodeKeys.search('óculos', 'node-1'));
    expect(nodeKeys.search('chave').slice(0, 2)).toEqual([...nodeKeys.searches()]);
  });

  it('permite invalidar todos os caminhos afetados por mover ou renomear um node', () => {
    expect(nodeKeys.path('node-a')).toEqual(['nodes', 'path', 'node-a']);
    expect(nodeKeys.path('node-b').slice(0, -1)).toEqual([...nodeKeys.paths()]);
  });
});
