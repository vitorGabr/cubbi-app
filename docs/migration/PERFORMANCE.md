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
