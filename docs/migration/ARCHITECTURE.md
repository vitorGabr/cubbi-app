# Arquitetura Swift — contratos e organização

## Monorepo

- Raiz: recursos de marca em `assets`, contratos em `packages/contracts` e documentação. Por decisão do autor em 29/12, a aplicação Expo e suas ferramentas foram removidas da branch de migração; a master original permanece intacta.
- `apps/ios-native`: projeto iOS e recursos próprios, pacote Swift para domínio, transporte e armazenamento; UI nativa. `apps/android-native`: reservado, sem app falso ou projeto Android prematuro.
- `docs/migration`: matriz de paridade, decisões, plano, performance e andamento. Futuramente contratos estáveis e fixtures API comuns em `packages/contracts` após conferência backend.

## Dependências e divisão de ownership

`CubbiCore` (Swift Package) contém tipos Codable/Sendable, configuração explícita, transporte HTTP, Keychain/session e GRDB. O app injeta serviços concretos por composição, usa SwiftUI, Observation para estado de apresentação, NavigationStack e TabView oficiais. UIKit para câmera/controles que precisarem. UI observa armazenamento e estados independently, sem carregar inventário completo. Sem singleton de sessão global; injetar instancia por usuário, ambiente de teste isolado.

Base Foundation: `JSONValue`, `Node`, `NodeListItem`, `NodeDetails` com envelope, datas e metadados preservados. `APIClient` baseado em URLSession e URLComponents, Accept JSON, Accept-Language + X-Timezone, cookie Better Auth; sem retry inseguro. Credenciais Keychain com proteção e limpeza. Operações async fora da MainActor, DTOs Sendable; erros sem log de cookies/tokens ou usuários.

## Armazenamento e sincronização

Os nós (`src/features/nodes/types/node.types.ts`) possuem id, parentId nullable, título, descrição nullable, metadata JSON arbitrário, childrenCount, sortKey e timestamps. Raiz = ambiente; qualquer nó pode ter filhos. Listas incluem thumbnailUrl e ancestors; detalhes agregam path, images, properties, reminders, history. Não inventar DTOs do Swagger antigo: comparar `src/features/**/services/apis`.

SQLite GRDB: DB por ID de usuário com isolamento e geração de sessão. `nodes`, `scope_membership` e `scope_state` separam metadados e membership autoritativa por roots/children/recents; substituir membership apenas em resposta completa e bem-sucedida, sem apagar nó globalmente quando movido. Registrar completude e frescor. Não persistir dados compartilhados sem proveniência; rotas de compartilhamento usam mesmo ID da árvore e API não distingue posse nos tipos. Excluir acesso negado e garantir que apenas nós alcançáveis a partir de roots próprias verificadas sejam expostos na busca. Limpar cache no logout/troca e descartar respostas tardias de outra geração. `node_details` armazena bundles completos; signed image URLs expiradas não são cache permanentemente válido.

FTS5 normaliza diacríticos/minúsculas, busca substring com trigram para >=3 caracteres, fallback limitado/SQL `instr` 1–2 caracteres, ranking título > descrição > propriedade, updatedAt decrescente, escopo descendants excluindo root. A busca remota continua disponível; local é parcial enquanto a cobertura não estiver validada. O app atual persiste queries nodes/reminders/insights bem-sucedidas por 7 dias, demais não. Nenhum cursor incremental, tombstone, ETag ou idempotency key comprovado: refrescar scopes incrementalmente conforme navegação. Sem escrita offline/queue, POST ambíguo não deve ser repetido automaticamente; reconciliar resposta/refresh e exibir estado erro. Não alterar backend.

## Identidade e requisitos

Bundle `com.ondeta`, scheme `ondetaapp`, associated domains `cubbi.site` e `www.cubbi.site`, Apple Sign-In, pt-BR/en/es; manter o bundle em release com equipe e capabilities existentes. Não importar cache ou credenciais Expo sem confirmar formato e acesso Keychain; reautenticação e recarga segura é fallback. Validar targets suportados em Xcode; Liquid Glass oficial em iOS 26+ condicionado a disponibilidade, fallback nativo em sistemas suportados.

## Baseline verificada de compatibilidade

Expo SDK 58 suporta iOS 16.4+ (https://docs.expo.dev/versions/v58.0.0/). Não elevar o deployment target silenciosamente: usar ObservableObject/@Published para estados que precisam suportar 16.4; Observation sob disponibilidade quando tecnicamente vantajoso. Liquid Glass oficial condicionado a iOS 26. Swift 6 toolchain estável em runner macOS com Xcode compatível; deployment 16.4.

## APIs críticas

- Better Auth 1.7.12: POST /api/auth/email-otp/send-verification-otp `{email,type:"sign-in"}`, POST /api/auth/sign-in/email-otp `{email,otp}`, GET /api/auth/get-session (`disableCookieCache=true` no recovery), POST /api/auth/update-user {name}, POST /api/auth/sign-out, DELETE /me {confirmation}. Google social POST /api/auth/sign-in/social segue Expo proxy (expo-origin ondetaapp://, x-skip-oauth-proxy true, callback ondetaapp://sign-in, proxy /api/auth/expo-authorization-proxy), ASWebAuthenticationSession e validação callback/cookie. Apple idToken token/nonce/user.name e additionalData.authorizationCode. Não inventar Bearer. Session owner/expiry, cookie Keychain e singleflight; nova sessão não pode expor DB de outra conta. SDK legado SecureStore `onde-ta_cookie`, `onde-ta_session_data` pode conter chunks; não importar sem validação do grupo Keychain e versão física.
- GET /nodes/roots, /nodes/{id}/children, /nodes/{id}/details, /nodes/search?q&rootId&limit&offset, POST /nodes, PATCH /nodes/{id}, PATCH /nodes/{id}/move, DELETE /nodes/{id}. FTS local parcial e páginas. Foto: POST /nodes/{id}/images/uploads `{mimeType,sizeBytes}`, PUT upload usando somente headers assinados, POST /nodes/{id}/images/{imageId}/complete `{}`, GET/DELETE images, PUT /nodes/{id}/images/order `{imageIds}`.
- Catálogo foto: POST /nodes/{placeId}/photo-scans `{mimeType}`, PUT assinado, POST /nodes/{placeId}/photo-scans/{scanId}/suggestions timeout 60s, POST /nodes/{placeId}/photo-items `{items:[{title,quantity,brand,color,icon}]}`. JPEG 1024 px qualidade .7, até 50 objetos/qty 9999. Fotos normais JPEG 1600 px qualidade .7 máximo 10 MiB, até 3 uploads paralelos, limite plano free 1/pro 10; manter ordem remota confirmada independentemente dos drafts. Cache por usuário e versão, sem cookie no signed host.
- RevenueCat: chave SDK pública appl_ em release, test_ só debug, entitlement pro, appUserID Better Auth user.id. GET /me/subscription, POST /me/subscription/sync após compra/restore; retry sync, nunca repetir compra após falha. Preços reais de StoreKit/RC.
- Assistente POST /assistant/chat JSON `{messages:[{id,role,parts:[{type:"text",text}]}]}`; últimos 7, até 2k chars/mensagem e 24k JSON, prompt máximo 1000. AI SDK UI-message SSE start/data-status/text-start/text-delta/data-reference/text-end/finish/error. EOF sem finish stop é falha; cancelar ao sair/trocar conta.
- Deep links: cubbi.site/entrar#email=...&code=... OTP 6 dígitos; /c/{code} e ondetaapp://c/{code} uppercase [A-Z0-9-]{4,32}; preservar convite até sessão + nome, abrir preview sem autoaceite. GET /app/version controla atualização opcional/obrigatória.
- Push: API POST /me/push-devices recebe apenas formato ExpoPushToken. Locked Expo SDK possui broker interno `https://exp.host/--/api/v2/push/getExpoPushToken` (APNs + installation UUID + appId + projectId + development), sem contrato público estável confirmado; não fazer chamada de produção ou marcar válido até integração física e contrato aprovados.

## Proveniência de leituras e cobertura local (onda 3)

A revisão read-only do backend relevante confirmou que endpoints globais autenticados de roots, recentes, busca sem escopo, lembretes e insights são vinculados ao proprietário da sessão. A versão implantada não foi verificada independentemente. Somente endpoints globais com essa proveniência são elegíveis para snapshots próprios de sete dias; endpoints de nó/compartilhamento não assumem propriedade. O snapshot de recentes não sintetiza nós ancestrais nem torna nós não verificados mutáveis. A confirmação de ownership para detalhes de resultados ainda não carregados é segura e separada.

O sincronizador de leitura visita no máximo oito escopos faltantes/expirados por execução, duas chamadas simultâneas, seleção SQL e estado retomável, sem materializar inventário inteiro. A busca permanece explicitamente parcial quando faltam escopos ou detalhes/propriedades indexadas, ou quando um escopo muito grande não possui paginação no servidor. Não há fila de mutação offline. Para suportá-la com segurança são necessários contratos de idempotência por operação/client ID, controle de versão ou CAS, delta cursor e tombstones/revogação, paginação determinística, resolução de conflitos e confirmação transacional; exigir validação e autorização antes de modificar backend/produção.

### Revisão de segurança da quarta onda

- A fronteira de mutações pessoais no repositório exige prova de árvore própria para o alvo, destino e âncora; criação raiz aceita parent nil. IDs ainda desconhecidos são validados por detalhe/caminho e escopo próprio antes da mutação. Compartilhamento usa seu serviço e grants próprios.
- Revogação é parte da versão de acesso, além da versão de imagem. Remoção autoritativa anuncia início, incrementa ticket de acesso, persiste barreira e reconcilia DB com CAS; anuncia fim após a limpeza. UI cancela tarefas e oculta snapshots no começo; no fim relê somente cache autorizado, sem loop de rede. Sessão encerra visibilidade e invalida cache.
- Detalhes e propriedades têm validade e recência próprias porque o backend pode alterar uma propriedade sem tocar updatedAt do nó. TTL máximo 7 dias; cobertura de detalhes frescos só considera 5 minutos. Sincronização em background atualiza no máximo dois detalhes faltantes/antigos por onda, além das oito consultas de escopo; uma cobertura parcial nunca vira certeza.
- Em autenticação nativa Better Auth, jar candidato fica isolado durante rotação e a identidade do proprietário é revalidada por GET de sessão antes de instalar/persistir. Exige correspondência de token e formato de cookie assinado; servidor continua responsável por verificar HMAC. Nenhuma credencial via fixture de produção.
