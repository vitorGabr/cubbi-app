# cubbi

Aplicativo mobile para registrar onde objetos foram guardados e encontrá-los por inventário, cômodo, pasta ou busca. A interface segue o protótipo mobile fornecido e funciona em Android e iOS com Expo Router.

## Requisitos

- Bun
- Expo SDK 57
- API do cubbi acessível pelo dispositivo ou emulador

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

O analytics de produto usa o PostHog. Sem `EXPO_PUBLIC_POSTHOG_KEY`, nenhum evento é enviado e o app continua funcionando. `EXPO_PUBLIC_POSTHOG_HOST` é opcional; vazio usa `https://us.i.posthog.com`. Nos builds da EAS, defina as duas no ambiente do Expo. A chave do projeto é pública (`phc_...`).

O pedido de avaliação da loja não usa variável de ambiente. Ele aparece depois de um momento de sucesso (o quinto item, a Bibi achando algo ou um convite aceito), no máximo uma vez a cada 90 dias, e nunca na primeira sessão.

## Desenvolvimento

```bash
bun run start
```

Também estão disponíveis `bun run android` e `bun run ios`.

## Tamanho do bundle

Importe ícones do Lucide por `lucide-react-native/icons/<icone>` (só os registrados em
`shared/components/ui/app-icon.tsx`) e fontes pelo subdiretório de cada peso. Os ícones 3D são
WebP locais em `assets/icons-3d`, em quatro variantes (96, 256, 384 e 768 px) geradas por
`bun run icons:optimize <arte>` a partir da arte original, que não é versionada. O `Icon3D` escolhe
a variante pela densidade da tela porque o expo-image decodifica assets locais na resolução
intrínseca do arquivo — um ícone de 768 px vira um bitmap de 2,25 MB mesmo dentro de uma view de
20 dp. Os ícones de navegação (abas, engrenagem do cabeçalho e lupa da busca) seguem a mesma ideia
em `assets/nav`, com dois tiers (128 e 256 px) gerados por `bun run icons:nav <pasta-da-arte>`; o
mesmo comando rasteriza os PNGs @1x/@2x/@3x das abas do `NativeTabs` do iOS. Os imports da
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
release, e `plugins/with-android-optimizations.ts` troca `proguard-android.txt` por
`proguard-android-optimize.txt` (o primeiro contém `-dontoptimize` e zera a fase de otimização do
R8) e remove do tema os atributos de barra de sistema descontinuados no Android 15.
Essas otimizações nativas exigem um novo APK/AAB; uma atualização OTA não as aplica.

Os ícones de aplicativo, a marca usada dentro do app e o splash são regenerados de forma
determinística a partir de `assets/brand` com:

```bash
bun run brand:generate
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
coleta métricas nativas em Android e iOS.

## Qualidade

```bash
bun run check    # Oxlint, Oxfmt, tipos e testes, em paralelo
bun run verify   # check + Expo Doctor, o mesmo que o CI roda
```

Os checks rodam em camadas, da mais barata para a mais completa. Cada camada roda só o que cabe no
seu tempo, e o CI é a fonte da verdade, porque os hooks locais podem ser pulados.

| Camada                  | Quando                                 | O que roda                                                                                                        |
| ----------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pre-commit` (lefthook) | `git commit`, menos de 1 s             | Oxfmt corrige e restaga os arquivos staged, Oxlint neles e Gitleaks no diff staged                                |
| `pre-push` (lefthook)   | `git push`, cerca de 8 s               | `bun run check`, mais Expo Doctor quando o push mexe em `package.json`, `bun.lock`, `app.config.ts` ou `eas.json` |
| Claude Code             | fim de cada turno que alterou arquivos | `bun run check`, e o agente volta a corrigir se falhar                                                            |
| CI (GitHub Actions)     | PR e push em `master`                  | Lint, formato, tipos, testes, Expo Doctor e Gitleaks no histórico inteiro                                         |

O próprio `bun install` instala os hooks. Se um clone estiver sem eles, rode `bunx lefthook install`.
A configuração fica em `lefthook.yml`.

Para varrer segredos também na máquina, instale o Gitleaks (`winget install Gitleaks.Gitleaks`). Sem
ele, o hook avisa e a varredura fica só no CI. Falsos positivos conhecidos ficam no
`.gitleaksignore`, um por fingerprint.

Não contorne um hook com `--no-verify`, `LEFTHOOK=0` ou trocando o `core.hooksPath`: corrija o que
ele apontou. No Claude Code isso é bloqueado mecanicamente por `scripts/claude-hooks`, ligados em
`.claude/settings.json`. Para desligar o gate de fim de turno numa sessão, inicie o Claude Code com
`CLAUDE_QUALITY_GATE=0`.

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

Dados remotos são gerenciados pelo TanStack Query, formulários pelo TanStack Form com Valibot, requisições pelo Axios e cookies nativos pelo Better Auth com Secure Store.
