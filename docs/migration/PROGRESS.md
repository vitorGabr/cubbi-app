# Progresso da migração

## 2026-12-29 — Baseline e auditoria inicial

- Branch `migration/swift-native` criada a partir de `3a6026e`, RN e master preservados.
- Orquestração: Tech Lead + auditorias independentes de arquitetura/dados, funcionalidades, integrações, mídia/QA. Overrides Astra solicitados retornaram não suportado neste executor; fallback para agentes disponíveis.
- Ambiente cloud Linux; sem Xcode ou Swift local identificados. GitHub público e runners padrão macOS gratuitos confirmados. CI nativo ainda não criado.
- Documentação inicial das 43 áreas de paridade, decisões, métricas e contratos. Sem implementação; sem builds/testes nativos; paridade verificada 0/43.
- Próximo: revisar auditorias e congelar contratos básicos, implementar fundação + testes, macOS CI e fluxo vertical de dados/autenticação.
- Bloqueios: push protocolo Expo; Swagger desatualizado; ausência de API de delta/offline-write; credenciais/entitlements e performance física não verificados. Não publicar produção nem modificar backend.
- Auditoria aprofundada dos contratos de Better Auth 1.7.12, SSE AI SDK, imagem assinada, RevenueCat e iOS mínimo 16.4 concluída. Os detalhes estão em ARCHITECTURE.md; 64 arquivos de testes RN inventariados, não executados. Verificação de compatibilidade Expo push broker ainda não autorizada/validada.

## Primeira onda — fundação e vertical slice

- Agentes: arquitetura/dados (GRDB e FTS5), integrações (Better Auth, transporte e sessão), funcionalidades (SwiftUI auth/inventário), mídia/design (assets, ImageIO, AVFoundation) + Tech Lead (projeto, CI, revisão). Cada agente possui pastas exclusivas; revisão cruzada antes de integrar a entrega.
- `apps/ios-native/`: projeto XcodeGen 2.49.1, Swift Package Core e projeto iOS 16.4, GRDB 7.12.1, UI e dados em módulos independentes, config de desenvolvimento e bundle `com.ondeta`. Assets gerados a partir dos originais e fonte Plus Jakarta Sans do pacote já fixado no bun.lock. `packages/contracts/api-surface.json`: inventário do cliente (70 métodos/paths), reutilizável para futuro Android; não é OpenAPI de produção.
- Implementação inicial: sessão, OTP, Apple/Google vias contratos existentes, onboarding, Home, árvore, busca, detalhe e CRUD, mídia local e design. Não considerar completas funcionalidades ausentes como partilha, empréstimos, editor de propriedades/lembretes, streaming assistente, paywall, escrita de foto e push. Todas dependem de revisão e testes nativos; paridade validada ainda 0/43.
- Testes RN baseline: 529 testes passaram em 64 arquivos, typecheck e lint concluídos. A primeira checagem apontou formatação dos novos documentos/manifest; após ajuste, bun run check passou integralmente (529 testes, 0 falhas).
- Geração de assets na nuvem Linux: 163 imagesets e cinco pesos da fonte original (checksum verificado); validação YAML/plists local. Swift/iOS ainda sem build (Linux sem Swift/Xcode); workflow macOS criado para CI com logs e resultados, sem runner pago.
- Revisão independente de segurança identificou e orientou correções de expiração da sessão, falha de Keychain no logout, consistência de conta/APIClient, revogação de dados em requisições simultâneas, timestamps de cache, capa removida e reordenação, processamento de criação do banco fora da MainActor. Os testes nativos permanecem pendentes: não tratar revisão estática como aprovação de release.
- Segunda onda iniciada em áreas isoladas: contratos/UI de propriedades, lembretes e insights; APIs/UI de fotos e catálogo IA; compartilhamento/empréstimos; assistente streaming e RevenueCat; preferências, atualização e notificações. Somente integrar depois de revisar a primeira onda e suas interfaces.
- PR de fundação preparado na branch auxiliar `migration/ios-foundation` para `migration/swift-native`, com 23 testes XCTest de Core escritos (12 auth + 11 dados) e um teste de interface para onboarding/email. Build/teste Swift ainda não executados no ambiente Linux. O CI macOS faz a primeira execução; nenhum merge para master ou publicação.

- PR #18 primeiro run do CI macOS: https://github.com/vitorGabr/cubbi-app/actions/runs/52618324476. Setup XcodeGen, assets, resolução e testes Swift Core passaram; build iOS/simulador ainda em andamento. O primeiro evento push foi substituído pelo evento PR por controle de concorrência. CI Expo separado: lint, formato, tipos, 529 testes e Gitleaks passaram; Expo Doctor 19/20 falhou por 27 versões antigas no lockfile Expo 58. O package.json, bun.lock, app.config.ts e CI original têm hashes idênticos à base master; não atualizar dependências RN durante migração sem validar Android.
- CI macOS run 52618324476: Xcode 26.6 / Swift 6.3.3, 24 testes Swift Core executados, 0 falhas. Build de app parou em `CubbiPhotoPicker.swift`: PhotosPickerItem não encontrado (faltava importar SwiftUI junto de PhotosUI). Corrigido no próximo commit, junto das correções de consistência/revogação revisadas. Testes de interface ainda não executados nesta tentativa.

## Segunda onda — módulos e integração

- Branch auxiliar `migration/product-flows` guarda os módulos implementados de assistente SSE, RevenueCat SDK, perfil/configurações/atualização, fotos assinadas e catálogo IA, empréstimos/compartilhamento, convites/pedidos/atividade, propriedades, lembretes/insights, GRDB por conta e buscas recentes. PR de fundação #18 ainda em CI, não integrar prematuramente.
- Correções de revisão: restrição de permissões pré/pós consulta em compartilhamento, recorte de ancestrais à raiz autorizada, proteção contra operações ambíguas duplicadas (HTTP 408/5xx), limites SSE e invalidação de sessão, cancelamento de câmera/upload e descarte seguro de arquivos, invalidação de snapshots após revogação/mutação, local-first cache 7 dias somente quando propriedade comprovada, busca paginada sem expor contagem de itens não autorizados.
- 741 chaves por idioma no catálogo nativo (pt-BR, inglês, espanhol) e verificador estático, bundle explícito para idioma escolhido. Mais casos de interpolação/plurais e testes em simulador/real ainda necessários.
- A App Store está em 2.0.7, porém master auditada é 2.0.6. SHA exata da build publicada não foi confirmada. Preservar avaliação de paridade com código repository e release distribuído separadamente. Marketing version nativa 2.0.8 provisória, sem publicação.
- Push: implementação de hooks APNs/registro Expo isolada, envio real fica desabilitado até verificar contrato/ponte e credenciais. RevenueCat usa SDK nativo 5.115.1, chave iOS pública configurável fora do Git; teste sandbox e produção ainda não verificados.
- QA: harness explicitamente DEBUG + loopback e fixtures sintéticas, com serviços reais e sem produção; benchmark GRDB 10 mil nós e 30 amostras de cada operação preparado, ainda não medido.
- Paridade aceita end-to-end ainda não certificada; 24 testes Core passaram na fundação, segunda execução do CI da interface pendente.

- Segunda onda: análise sintática de 101 arquivos Swift sem erros de parser e verificador de localização 741 chaves × 3 idiomas (454 literais diretos verificadas). Isso é verificação estática, não compilação. Fluxos UI sintéticos e benchmark serão executados em runner macOS standard Xcode 27; imagens de teste sintéticas serão exportadas para logs se a execução for bem-sucedida, sem TestFlight/EAS ou armazenamento de artefatos pago.

- PR #19: tentativa inicial Xcode 27 run 52621765258 foi encerrada antes da alocação de runner, sem teste Swift/UI. Nova tentativa em runner macOS 26 Intel padrão público (sem custo adicional), alinhada à correção de compilação da fundação em `d50bdcc`. Xcode 27 continua uma validação futura se a capacidade standard estiver disponível; resultados Intel e ARM de simulador não equivalem a dispositivo físico.

- CI da segunda onda 52624511951: 87 testes XCTest Core executados, zero falhas. Compilação do app falhou por shadowing do `error` implícito em blocos `catch` de SubscriptionView; corrigido com `self.error` também em InventoryDraftPhotos, que tinha o mesmo padrão. Nova execução de CI necessária; UI ainda não validada.

- Run 52626885446: 87 testes Core, app+test bundle compilaram; três testes UI de fato executaram e falharam porque nem o botão `auth.welcome.next` nem o campo `auth.email` estavam disponíveis. Hipótese de propagação do identificador do VStack pai, removido identificador de container não usado; aguardar tela real, adicionar árvore/screenshot diagnóstico exclusivamente fixture loopback e exportar imagem mesmo em falha. Sem relaxar asserções. Repetir testes para confirmar causa.
