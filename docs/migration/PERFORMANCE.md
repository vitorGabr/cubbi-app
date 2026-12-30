# Performance — objetivos e protocolo

| Métrica                      |                         Meta | Resultado atual |
| ---------------------------- | ---------------------------: | --------------- |
| Cold launch + dados locais   |                      <500 ms | Não medido      |
| Busca local (10.000 objetos) |                       <30 ms | Não medido      |
| Pasta cache                  |                       <50 ms | Não medido      |
| Detalhe cache                |                       <50 ms | Não medido      |
| Scroll                       | 120/60 FPS conforme hardware | Não medido      |
| Memória idle                 |         <100 MB preferencial | Não medido      |

Baseline RN: Home coordena roots, recents (limite 100) e lembretes; cache persistido query schema 2, validade 7 dias; fallback offline filtra cache em JS, não índice SQL. Imagens usam Expo Image/cache e manipulação client, mais JS/bridge e queries independentes. Estas são hipóteses de custo, não medições de gargalo. Swift: leitura de scopes locais primeiro, observação granular, query/index paginada, operações pesadas fora MainActor, downsampling ImageIO/AVFoundation, limitação de concorrência, tarefas canceláveis, cache com limite e limpeza por sessão.

Protocolo: XCTest/XCTestMetrics e Swift Testing para regressão; fixtures sintéticas 10k objetos, palavras com acentos, árvore profunda, dados privados de dois usuários; registrar versão/commit, modelo de aparelho, iOS, build Release, cache frio/quente, dataset, tamanho e mediana/p95 de ≥30 iterações quando aplicável. Instruments Time Profiler, Allocations, Leaks, SwiftUI/Animation Hitches e MetricKit em aparelho físico. CI simulador serve para testes de correção e tendência, não equivalência a aparelho. Não incluir números estimados como resultados. Separar inicialização processo, primeiro frame e primeiro conteúdo. Network link conditioning e validação de troca de conta/conflitos/sem rede.

## Onda 3

Cache privado em memória limitado a 16 MiB e 64 entradas com downsampling e invalidação de sessão/propriedade. Sincronização em background limitada a oito escopos e duas chamadas simultâneas, sem writes offline. Consulte [procedimento físico](PHYSICAL_PERFORMANCE.md) para Instruments/MetricKit e 30 observações, e o teste Core com 10 mil nós para tendência no host macOS. Nenhum tempo físico ou resultado de benchmark foi registrado ainda.

## Primeira medição real — CI 52624511951 (29/12/2026 UTC)

Swift 6.3.3, Xcode 26.6, macOS 26.7.3, runner Intel x86_64 (4 CPUs lógicas/15.03 GB), **Debug em host macOS, não iPhone nem simulador**. Banco SQLite em disco aquecido com índices FTS trigram; fixture sintética de 10.000 nós, 10 ambientes, 90 pastas, 110 filhos por pasta, profundidade 3, 30 detalhes em cache. Ingestão inicial: 23.971,475 ms. 3 aquecimentos, 30 amostras, ContinuousClock, inclui actor hop e decode; não inclui ingestão, rede ou UI.

| Operação                       | p50 (ms) | p95 (ms) | Min (ms) | Máx. (ms) |
| ------------------------------ | -------: | -------: | -------: | --------: |
| Busca global, 20 resultados    |  153,300 |  371,386 |   93,278 |   400,134 |
| Busca em escopo, 19 resultados |  175,624 |  306,392 |  111,309 |   329,951 |
| Pasta em cache, 110 filhos     |  187,875 |  448,448 |  101,878 |   666,678 |
| Detalhe em cache               |   47,407 |  142,769 |   23,677 |   223,068 |

[Logs oficiais](https://github.com/vitorGabr/cubbi-app/actions/runs/52624511951). **As metas não estão demonstradas:** busca e pasta ficaram acima dos alvos até neste cenário host/Debug; detalhe p95 também. Revisar custo de CTE recursiva, N+1 de caminho e FTS, aplicar otimizações sem reduzir prova de acesso, repetir o mesmo fixture e executar Release em aparelhos físicos conforme roteiro. Não extrapolar FPS, memória ou inicialização; nenhum dado físico coletado.

### Investigação e otimização SQL — quinta onda

A investigação isolou varreduras recursivas repetidas e N+1 de caminho no SQLite. Em Linux (SQLite 3.55, Python SQL + JSON, fixture sintética local em disco com 10.000 nós, 30 iterações aquecidas), a comparação controlada da implementação SQL antiga e nova apresentou:

| Operação        | Antes p50/p95 ms | Depois p50/p95 ms |
| --------------- | ---------------: | ----------------: |
| Busca global    |  35,948 / 45,497 |     1,583 / 3,805 |
| Busca em escopo | 51,559 / 111,521 |     1,701 / 2,838 |
| Pasta           |  40,611 / 49,545 |     0,352 / 0,489 |
| Detalhe         |  16,239 / 22,819 |     0,063 / 0,152 |

EXPLAIN QUERY PLAN verificou FTS dirigindo busca pelo rowid, chave de escopo/anterior e materialização única de correspondências. Busca seletiva valida ancestralidade de cada candidato; busca ampla/curta visita uma vez apenas a árvore autorizada. Cache de caminho somente dentro da transação, não persistido; TTL de propriedade, provas de propriedade, revogação, total e paginação preservados. Testes SQL verificaram termos curtos, amplos (9.910 resultados globais), página vazia com total, órfão e ciclo destacado.

**Não confundir com o benchmark Swift macOS nem com iPhone.** A comparação Linux indica redução do custo SQL isolado, não comprova metas de produto. A próxima execução Swift deve repetir o mesmo fixture/macOS e depois medir em dispositivo Release. Ingestão permanece um gargalo a investigar.

## Segunda medição Swift após otimização — CI 52629071563

Mesma classe de runner Intel/macOS 26.7.3, Swift 6.3.3, Debug, 10.000 registros sintéticos em SQLite disco aquecido, 30 amostras/3 warmups, actor hop e decode. 151 testes Core passaram sem falhas. Ingestão 34.476,645 ms (otimização da sexta onda ainda não incluída).

| Operação         | p50 (ms) | p95 (ms) | min (ms) | max (ms) |
| ---------------- | -------: | -------: | -------: | -------: |
| Busca global     |   20,075 |   27,306 |   15,587 |   31,345 |
| Busca em escopo  |   16,012 |   21,202 |   12,236 |   21,861 |
| Pasta 110 filhos |   14,320 |   19,707 |    9,019 |   19,964 |
| Detalhe          |    2,451 |    3,023 |    1,697 |    3,134 |

[Run oficial](https://github.com/vitorGabr/cubbi-app/actions/runs/52629071563). Busca/pasta/detalhe atingiram metas p95 no host Debug, comparado p95 original 371,386 / 448,448 / 142,769 ms. Não confundir com iPhone: sem métricas físicas de lançamento/frame/memória; medição Release em aparelhos permanece exigida.

### Ingestão e snapshots idênticos — sexta onda

O benchmark isolado de investigação em SQLite 3.55/Linux, 10.000 registros sintéticos em disco e replay controlado de SQL + JSON, atribuiu a maior parte do custo a seis consultas de limpeza recursiva em cada um dos 101 escopos: carga inicial 6,985 s (6,415 s limpeza, 91,8%); atualização idêntica 13,432 s (12,674 s limpeza, 94,4%). A versão experimental com preflight em lotes, sem regravar associações/FTS idênticas e somente executando prune quando há omissão destrutiva, movimentação ou revogação, mediu 0,266 s inicial e 0,200 s repetida. O teste SQL de remoção verificou 10.000→9.000 nós e entradas FTS.

A correção foi reconstruída a partir da versão exata publicada após a reinicialização do ambiente de nuvem; as medições acima referem-se à versão experimental anterior, não ao binário Swift reconstruído. Nova migração v7 aplica limpeza única para estabelecer a invariável; revisões, fetchedAt e barreiras de acesso continuam avançando mesmo com dados idênticos. Dois testes de regressão adicionais serão executados no CI. Repetir a medição Swift/Core e em iPhone real; não tratar números Linux como métricas finais.

## Terceira medição Swift — sexta onda consolidada, CI 52635880684 (tentativa 2)

Runner standard ARM64 macOS 15.8.3 (build 24H241), 3 CPUs lógicas/7 GB, Swift 6.2.4/Xcode 26.3, Debug. Mesmo fixture definido no benchmark: 10.000 nós sintéticos em SQLite aquecido em disco, 3 warmups e 30 amostras; actor hop + decode, exclui rede, ingestão, UI. Ingestão do fixture: 3.598,901 ms. 153 Core/0 falhas.

| Operação                       | p50 (ms) | p95 (ms) | Mín (ms) | Máx (ms) |
| ------------------------------ | -------: | -------: | -------: | -------: |
| Busca global, 20 resultados    |    5,937 |   27,400 |    4,714 |   31,583 |
| Busca em escopo, 19 resultados |    5,828 |   12,109 |    3,635 |   13,725 |
| Pasta em cache, 110 filhos     |    3,897 |   10,666 |    2,917 |   12,502 |
| Detalhe em cache               |    0,733 |    1,846 |    0,568 |    1,955 |

[Log CI](https://github.com/vitorGabr/cubbi-app/actions/runs/52635880684). A ingestão ficou muito menor que o host Intel anterior, mas hardware/SO/toolchain também mudaram, portanto não atribuir a melhora inteira à otimização. A busca global variou entre p95 27,306 e 31,715 ms em duas execuções Intel da quinta onda e 27,400 ms nesta ARM; metas são de engenharia, não garantia física. UI: 3/5 passaram; duas regressões aguardam nova execução. Nenhuma medição em aparelho físico, FPS ou memória foi inferida.

### Repetição ARM — run 52642589573 tentativa 2

153 Core/0, mesmo host ARM macOS 15.8.3 Debug/fixture 10k em disco: ingestão 2.637,814 ms; p50/p95 global 5,484/12,910 ms, scoped 4,243/9,747 ms, pasta 3,452/11,626 ms e detalhe 0,717/1,860 ms. UI 4/5, regressão de ciclo de vida do editor em correção. Não é medição de iPhone físico.

### Verificação final Intel — run 52653702185

Host macOS 26.7.3 Intel x86_64, 4 CPUs lógicas/15,03 GB, Swift 6.3.3 e Xcode 26.6, Debug; mesmo fixture sintético SQLite em disco aquecido, 10.000 nós, 3 aquecimentos/30 amostras; actor hop + consulta/decode, não rede/UI. Ingestão 6.282,707 ms; 153 Core e 5 UI sem falhas.

| Operação         | p50 (ms) | p95 (ms) | mín (ms) | máx (ms) |
| ---------------- | -------- | -------- | -------- | -------- |
| Busca global     | 18,170   | 21,333   | 11,089   | 27,409   |
| Busca em escopo  | 13,349   | 16,489   | 10,836   | 19,522   |
| Pasta 110 filhos | 11,556   | 14,554   | 7,757    | 14,744   |
| Detalhe          | 2,263    | 2,794    | 1,542    | 2,841    |

[CI nativo verde](https://github.com/vitorGabr/cubbi-app/actions/runs/52653702185). Em comparação com o primeiro host Intel Debug, a ingestão medida passou de 23.971,475 ms para 6.282,707 ms (execuções distintas e hardware da mesma classe, não o mesmo aparelho). p95 de busca/pasta/detalhe neste host atende metas de leitura. Sem afirmar tempo de primeiro pixel, memória, FPS ou performance em iPhone físico.

### Revalidação Intel — run 52701604455

Host macOS 26.7.3 Intel x86_64, 4 CPUs lógicas/15.03 GB, Swift 6.3.3/Xcode 26.6, Debug; 10.000 nós sintéticos, SQLite em disco aquecido, 3 aquecimentos/30 amostras, actor hop + consulta/decode. Ingestão 15.277,791 ms, variabilidade entre execuções de host. 153 Core sem falha, UI nove casos únicos aprovados após repetição.

| Operação | p50 (ms) | p95 (ms) | mín (ms) | máx (ms) |
| --- | ---: | ---: | ---: | ---: |
| Busca global | 16,570 | 29,464 | 11,662 | 77,661 |
| Busca em escopo | 11,578 | 21,543 | 8,658 | 27,360 |
| Pasta 110 filhos | 9,829 | 23,619 | 7,569 | 30,143 |
| Detalhe | 1,687 | 3,179 | 1,444 | 3,544 |

[Run 52701604455](https://github.com/vitorGabr/cubbi-app/actions/runs/52701604455). Metas p95 de leitura atendidas neste host, não certificação em dispositivo físico. O pico de busca foi 77,661 ms e a ingestão variou; medir Release em iPhone, memória, scroll e inicialização permanece obrigatório.
