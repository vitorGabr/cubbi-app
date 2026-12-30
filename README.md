# Cubbi

Monorepo de aplicativos nativos para organizar e localizar os objetos da casa.

| Diretório | Responsabilidade |
| --- | --- |
| `apps/ios-native/` | SwiftUI, Swift Concurrency, GRDB/SQLite, integrações nativas |
| `apps/android-native/` | Reservado para a futura implementação Android nativa |
| `assets/` | Identidade visual e recursos reutilizáveis entre plataformas |
| `packages/contracts/` | Contratos da API e fixtures independentes de plataforma |
| `docs/migration/` | Arquitetura, paridade, decisões, desempenho e progresso |

## Desenvolver

Consulte [iOS nativo](apps/ios-native/README.md) para gerar o projeto Xcode, instalar dependências e executar os testes. O CI usa runners públicos macOS padrão e uma API sintética isolada para testes de interface.

A implementação React Native/Expo foi removida desta branch por decisão do autor. A versão Android legada continua disponível na [master original](https://github.com/vitorGabr/cubbi-app/tree/3a6026e422b35d63a68b721da835755f186a8402), que permanece intacta. Ainda não há aplicativo Android nativo compilável nesta branch.

A migração não equivale a uma publicação: acompanhe a [paridade funcional](docs/migration/FEATURE_PARITY.md), [validação](docs/migration/VALIDATION.md) e [progresso](docs/migration/PROGRESS.md). Não altere produção nem publique sem autorização.
