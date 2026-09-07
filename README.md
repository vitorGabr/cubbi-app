# Onde Tá?

Aplicativo universal para registrar onde objetos foram guardados e encontrá-los por inventário, cômodo, pasta ou busca. A interface segue o protótipo mobile fornecido e funciona em Android, iOS e web com Expo Router.

## Requisitos

- Bun
- Expo SDK 57
- API do Onde Tá acessível pelo dispositivo ou emulador

## Configuração

Instale as dependências:

```bash
bun install
```

Copie `.env.example` para `.env.local` e informe uma URL absoluta alcançável pelo dispositivo:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.0.10:3000
```

Para autenticação nativa, a API Better Auth também precisa usar o plugin de servidor `@better-auth/expo` e confiar no esquema `ondetaapp://` (e nos endereços `exp://` durante o desenvolvimento).

## Desenvolvimento

```bash
bun run start
```

Também estão disponíveis `bun run android`, `bun run ios` e `bun run web`.

## Tamanho do bundle

Importe ícones do Lucide por `lucide-react-native/icons/<icone>` (só os registrados em
`shared/components/ui/app-icon.tsx`) e fontes pelo subdiretório de cada peso. Os ícones 3D são
WebP locais em `assets/icons-3d`, em duas variantes geradas por `bun run icons:optimize`. Os imports da
raiz dessas bibliotecas trazem módulos e assets que o app não usa. Imports apenas de tipos podem
continuar na raiz, pois são removidos na compilação.

O `.env` versionado habilita o tree shaking experimental do Expo nos bundles de produção, incluindo
builds e EAS Update. Para investigar uma incompatibilidade, defina **as duas** variáveis
`EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH` e `EXPO_UNSTABLE_TREE_SHAKING` como `0` no ambiente do comando.
Valide as telas em release ao atualizar dependências, especialmente os overlays e as animações.

Para medir o JavaScript minificado antes do bytecode Hermes, sem publicar uma atualização:

```bash
bunx expo export --platform android --no-bytecode --source-maps --output-dir .expo/bundle-analysis
```

Compare separadamente o JavaScript e os assets; os sourcemaps não contam como código executado.
O comando de medição desabilita o bytecode apenas nessa exportação. Os builds normais continuam
usando Hermes. No Android, `expo-build-properties` habilita R8 e remoção de recursos sem uso em
release. Essas otimizações nativas exigem um novo APK/AAB; uma atualização OTA não as aplica.

Os ícones de aplicativo e splash podem ser regenerados de forma determinística no Windows com:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/generate-app-assets.ps1 -OutputDirectory assets/images
```

## Métricas de inicialização

O [EAS Observe](https://docs.expo.dev/eas/observe/get-started/) está integrado ao projeto
`@vitor-org/onde-ta-app`. O layout raiz registra o primeiro render e marca o app como interativo
depois de carregar as fontes, resolver a sessão e liberar a splash, inclusive no login e em deep links.

O módulo exige um novo build nativo; uma atualização OTA não adiciona o Observe a builds antigos.
Para gerar um APK de validação com o perfil de release interno:

```bash
bun run build:preview
```

Abra esse build em um dispositivo e depois coloque o app em segundo plano para enviar as métricas.
Consulte o [painel Observe](https://expo.dev/accounts/vitor-org/projects/onde-ta-app/observe) ou a CLI:

```bash
bunx eas-cli@latest observe:metrics-summary --days 7
bunx eas-cli@latest observe:versions --days 7
```

O envio em builds de debug permanece desativado por padrão. O Observe não funciona no Expo Go e
coleta métricas nativas em Android e iOS; o app web continua disponível sem essa coleta.

## Monitoramento de erros (Sentry)

O SDK está configurado para a organização `vitor-gabr`, projeto `react-native`, com o DSN
público do projeto. Captura erros em produção e envolve o layout raiz junto ao Observe.
O envio fica desativado em desenvolvimento (`__DEV__`), e `sendDefaultPii` fica desativado.

Antes do próximo build, crie um Organization Auth Token no Sentry e cadastre
`SENTRY_AUTH_TOKEN` nos ambientes EAS usados (`development`, `preview` e `production`),
com visibilidade Sensitive ou Secret. O token autoriza uploads; o DSN não o substitui.
Para uploads locais, defina o token em `.env.local`, que já é ignorado pelo Git.
Nunca use o prefixo `EXPO_PUBLIC_` nesse token.

O plugin envia source maps nos builds nativos, dSYMs no iOS e símbolos/mapping R8 no Android.
O Metro mantém a integração Uniwind e adiciona os identificadores usados pelo Sentry.
É necessário gerar e instalar um novo build nativo; OTA não adiciona o SDK a builds antigos.

Após cada EAS Update, envie os source maps do mesmo `dist` gerado pela publicação:

```bash
bun run update:staging "Descrição da atualização"
bun run sentry:upload-sourcemaps
```

Para validar de ponta a ponta, use um build de release interno, capture temporariamente
`Sentry.captureException(new Error('Teste de integração do Onde Tá'))` e confira o evento
com stack trace legível no painel. Remova a chamada de teste depois da validação.

Referência: [Sentry com Expo e EAS](https://docs.expo.dev/guides/using-sentry/).

## Qualidade

```bash
bun run verify
```

O comando executa Oxlint, checagem de formatação (Oxfmt), verificação de tipos, testes unitários e Expo Doctor.

Para corrigir automaticamente:

```bash
bun run lint:fix   # oxlint --fix
bun run format     # oxfmt
```

O lint é configurado em `.oxlintrc.json` e a formatação em `.oxfmtrc.json`.

## Fluxo de desenvolvimento com agentes

O repositório inclui o SpecFlow localmente para transformar decisões em specs e mudanças pequenas,
verificadas e revisáveis. Consulte [o guia de uso](docs/specflow.md) para a sequência completa e os
prompts de cada etapa.

## Estrutura

- `src/app`: rotas públicas e protegidas do Expo Router.
- `src/features/auth`: sessão, cadastro, login por e-mail e Google e perfil.
- `src/features/inventories`: CRUD de inventários.
- `src/features/inventory-entries`: itens, locais, hierarquia, busca, movimentação e fotos.
- `src/shared`: cliente HTTP, cache, feedback e componentes reutilizáveis.
- `src/config`: validação centralizada de ambiente.

Dados remotos são gerenciados pelo TanStack Query, formulários pelo TanStack Form com Zod, requisições pelo Axios e cookies nativos pelo Better Auth com Secure Store.
