# Decisões e bloqueios

> Escopo atualizado em 29/12/2026: o autor autorizou a remoção do React Native/Expo da branch de migração. A master original (commit `3a6026e422b35d63a68b721da835755f186a8402`) permanece intacta; referências a `src/` e ao Expo nestes documentos são históricas. Android nativo permanece reservado, não compilável nesta branch. Os assets e contratos compartilhados foram preservados.

| ID  | Decisão                                                                                           | Justificativa / condição                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| D01 | Monorepo, RN raiz preservada, iOS em apps/ios-native, Android nativo futuro                       | Compatibilidade e desenvolvimento independente.                                                                                                |
| D02 | SwiftUI + APIs Apple, GRDB/FTS5, URLSession, Keychain                                             | Nativo, assíncrono, local-first, sem framework JS.                                                                                             |
| D03 | Leitura offline, escrita confirmada no servidor                                                   | Mutations atuais networkMode always, retry false; não há contrato de sync write/idempotência.                                                  |
| D04 | Contratos da implementação RN prevalecem sobre snapshot swagger.json quando divergem              | Swagger não contém rotas atuais details, sharing integral, loans, properties, catalog etc. Backend somente após aprovação.                     |
| D05 | Dados privados e compartilhados separados; sem cache persistente share sem prova de revogação     | Node payload não informa owner/share; generic node deep link também abre compartilhados.                                                       |
| D06 | Push nativo bloqueado para produção até ponte Expo ou APNs suportado                              | Swagger RegisterPushDevice exige Expo/ExponentPushToken; token APNs bruto inválido. Registrar callbacks nativos não equivale a push funcional. |
| D07 | Nenhuma telemetria nova de analytics por paridade                                                 | HEAD auditado não contém PostHog/analytics, embora versões anteriores tenham discutido.                                                        |
| D08 | Não reutilizar sessão Expo cegamente                                                              | Serviços/namespace Keychain e formato cookie precisam de prova; reautenticar de forma segura.                                                  |
| D09 | CI apenas runner macOS padrão, visibilidade pública confirmada                                    | GitHub Docs: https://docs.github.com/en/actions/reference/runners/github-hosted-runners; sem runners larger, sem publicar build.               |
| D10 | Não marcar integração Apple/Google/RevenueCat/push testada sem credenciais e ambiente apropriados | Testes isolados/contratos não provam serviço externo nem entitlement de release.                                                               |

| D11 | Manter iOS 16.4+ | Expo SDK 58 suporta 16.4; Observation somente quando disponível ou ObservableObject como fallback. |

## Bloqueios abertos

- Backend: APNs ou protocolo compatível Expo; não modificar serviços de produção sem autorização.
- Contratos Swagger desatualizados: obter backend/revisão real se houver necessidade de delta/offline writes, push ou ajustes OAuth.
- Produção/licenciamento: signing, Associated Domains/AASA, Apple Sign-In, Google browser OAuth, RevenueCat iOS public SDK key e sandbox. Nenhuma credencial secreta no repositório.
- Performance física e comparação visual requerem iPhone real e build autorizado fora desta CI.

### Privacidade e release

Manifesto nativo de APIs de motivo obrigatório inclui UserDefaults por preferências exclusivamente do app (CA92.1) e metadados de arquivos em armazenamento privado do app (C617.1), conforme [Apple](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacyaccessedapitypes/nsprivacyaccessedapitypereasons). A declaração de coleta e o relatório combinado dos SDKs precisam de revisão antes de release; não presumir que a auditoria local prova práticas do backend ou da loja.

### Compatibilidade opcional de push e sessão

- O código contém um broker compatível com o fluxo usado pelo SDK Expo existente e registro APNs nativo, porém desabilitado por padrão. Exige validar assinatura/ambiente/projeto, a entrega física real e remoção do token anterior, sem raw APNs no backend. O serviço externo não foi chamado nesta migração.
- A sessão Expo legada não contém origem verificável no cookie armazenado. A importação nativa é opt-in controlada, desabilitada até provar origem anterior e assinatura/TeamID, exige confirmação online do mesmo usuário/sessão antes de expor dados; caso contrário, reautenticação. Jamais restaurar sessão antiga após logout; não apagar credenciais legadas na tentativa.

### Revisão quatro: segurança antes de otimização

- Preferir negar mutação ou esconder temporariamente uma tela à possibilidade de mostrar dados após revogação ou operar fora do escopo. Provas de autorização e tickets não podem ser removidos para melhorar benchmark.
- Imagens efêmeras devem respeitar o menor deadline explícito/assinado, falhar fechadas com validade inválida e limpar preview no background/deadline. Temporários de mídia isolados por processo, protegidos completamente e expurgados no startup sem apagar arquivos da execução atual.
- O CI Intel compilou, mas não conseguiu inicializar XCTest em um caso. Tentar runner standard ARM com boot explícito e limites; não alterar status da suíte para sucesso sem execução dos testes. Acompanhamento GitHub Actions somente repositório público sem custos.
- Paginação não inventada: atividade suporta limite máximo 50, recentes limite máximo 100; prefixos de atividade são reobtidos com revalidação. A busca local utiliza paginação própria.
