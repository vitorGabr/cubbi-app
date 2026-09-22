import { describe, expect, it } from 'bun:test';
import { QueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import {
  collectCachedNodes,
  rankCachedNodes,
  searchCachedNodes,
} from '@/features/nodes/services/offline-search';
import type { NodeDetails, NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeProperty } from '@/features/properties/types/property.types';

function node(
  id: string,
  title: string,
  ancestors: NodeListItem['ancestors'] = [],
  overrides: Partial<NodeListItem> = {},
): NodeListItem {
  return {
    id,
    parentId: ancestors.at(-1)?.id ?? null,
    title,
    description: null,
    metadata: {},
    childrenCount: 0,
    sortKey: 'a',
    archivedAt: null,
    createdAt: '2026-08-10T12:00:00.000Z',
    updatedAt: '2026-08-10T12:00:00.000Z',
    thumbnailUrl: null,
    ancestors,
    ...overrides,
  };
}

const garagem = node('garagem', 'Garagem');
const furadeira = node('furadeira', 'Furadeira', [{ id: 'garagem', title: 'Garagem' }]);
const cozinha = node('cozinha', 'Cozinha');
const panela = node('panela', 'Panela de pressão', [{ id: 'cozinha', title: 'Cozinha' }], {
  description: 'Tampa com a válvula nova',
});

function cacheWith(): QueryClient {
  const queryClient = new QueryClient();
  queryClient.setQueryData(nodeKeys.roots(), [garagem, cozinha]);
  queryClient.setQueryData(nodeKeys.children('garagem'), [furadeira]);
  queryClient.setQueryData(nodeKeys.search('panela'), {
    data: [panela],
    meta: { total: 1, limit: 50, offset: 0 },
  });
  return queryClient;
}

describe('collectCachedNodes', () => {
  it('junta listas, resultados de busca e detalhes já abertos', () => {
    const queryClient = cacheWith();
    const details = {
      node: { ...node('caixa', 'Caixa azul', [{ id: 'garagem', title: 'Garagem' }]) },
      path: [
        { id: 'garagem', title: 'Garagem' },
        { id: 'caixa', title: 'Caixa azul' },
      ],
      images: [],
      properties: [],
      reminders: [],
      history: [],
    } satisfies NodeDetails;
    queryClient.setQueryData(nodeKeys.bundle('caixa'), details);

    const { nodes } = collectCachedNodes(queryClient);

    expect(nodes.map((entry) => entry.id).toSorted()).toEqual([
      'caixa',
      'cozinha',
      'furadeira',
      'garagem',
      'panela',
    ]);
    expect(nodes.find((entry) => entry.id === 'caixa')?.ancestors).toEqual([
      { id: 'garagem', title: 'Garagem' },
    ]);
  });

  it('deixa de fora a lixeira', () => {
    const queryClient = cacheWith();
    queryClient.setQueryData(nodeKeys.trash(), [
      node('velho', 'Rádio velho', [], { archivedAt: '2026-09-01T00:00:00.000Z' }),
    ]);

    expect(collectCachedNodes(queryClient).nodes.some((entry) => entry.id === 'velho')).toBe(false);
  });

  it('ainda usa a busca salva por quem procurou a palavra trash', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(nodeKeys.search('trash'), {
      data: [node('lixo', 'Trash bag')],
      meta: { total: 1, limit: 50, offset: 0 },
    });

    expect(collectCachedNodes(queryClient).nodes.map((entry) => entry.id)).toEqual(['lixo']);
  });
});

describe('rankCachedNodes', () => {
  it('ignora acentos e maiúsculas', () => {
    const results = rankCachedNodes(collectCachedNodes(cacheWith()), 'PRESSAO');

    expect(results.map((entry) => entry.id)).toEqual(['panela']);
  });

  it('põe o título antes da observação', () => {
    const queryClient = cacheWith();
    queryClient.setQueryData(nodeKeys.children('cozinha'), [
      node('valvula', 'Válvula', [{ id: 'cozinha', title: 'Cozinha' }]),
    ]);

    const results = rankCachedNodes(collectCachedNodes(queryClient), 'valvula');

    expect(results.map((entry) => entry.id)).toEqual(['valvula', 'panela']);
  });

  it('encontra pela marca salva nos detalhes', () => {
    const queryClient = cacheWith();
    const brand: NodeProperty = {
      id: 'brand',
      nodeId: 'furadeira',
      kind: 'brand',
      label: null,
      value: { type: 'text', text: 'Bosch' },
      createdAt: '2026-08-10T12:00:00.000Z',
      updatedAt: '2026-08-10T12:00:00.000Z',
    };
    queryClient.setQueryData(nodeKeys.properties('furadeira'), [brand]);

    const results = rankCachedNodes(collectCachedNodes(queryClient), 'bosch');

    expect(results.map((entry) => entry.id)).toEqual(['furadeira']);
  });

  it('respeita o ambiente escolhido', () => {
    const results = rankCachedNodes(collectCachedNodes(cacheWith()), 'a', 'cozinha');

    expect(results.map((entry) => entry.id)).toEqual(['panela']);
  });

  it('não devolve nada para um termo vazio', () => {
    expect(rankCachedNodes(collectCachedNodes(cacheWith()), '   ')).toEqual([]);
  });
});

describe('searchCachedNodes', () => {
  it('marca o resultado como vindo do aparelho', () => {
    const result = searchCachedNodes(cacheWith(), 'furadeira');

    expect(result.source).toBe('device');
    expect(result.meta.total).toBe(1);
  });
});
