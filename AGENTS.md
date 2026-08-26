# Onde Tá? — guia para agentes

App universal (Android/iOS/web) em Expo Router para registrar onde objetos foram guardados.

## Expo MUDOU

Leia a doc versionada exata em https://docs.expo.dev/versions/v57.0.0/ antes de escrever qualquer
código de Expo. Não confie em memória de SDKs antigos: APIs de `expo-file-system`,
`expo-image-picker` e `expo-router` mudaram.

Stack: Expo SDK 57 · React 19.2 · React Native 0.86 · TypeScript strict · Bun ·
TanStack Query + Form · Zod 4 · Axios · Better Auth · Uniwind (Tailwind v4) ·
PanelUI (`panelui-native`) · Oxlint/Oxfmt.

A doc do PanelUI é https://panelui.dev/docs (o índice em `/llms.txt`). A lib é pré-1.0 — leia a
doc da versão instalada antes de usar um componente novo, e prefira ler o fonte em
`node_modules/panelui-native/src/components/<x>/index.tsx`, que é onde estão as props reais.

## Arquitetura

Fatias verticais por feature. Nada de camadas globais por tipo de arquivo.

```
src/
  app/            páginas completas do Expo Router (params, hooks e composição visual)
  config/         env.ts (validação Zod do ambiente, falha no boot)
  features/<x>/
    components/   blocos visuais reutilizáveis da feature — nunca arquivos `*-view.tsx`
    forms/        formulários TanStack Form + schema Zod
    hooks/        <x>.keys.ts, <x>.query-options.ts, use-*-mutation.ts
    schemas/      schemas Zod de formulário
    services/apis/ uma função por endpoint + index.ts de barril
    types/        tipos do domínio (contrato da API)
  shared/         components/ (ui, form, feedback), lib/, services/, hooks/, design/
```

### Regras de fronteira

- **`src/app` contém a implementação completa das páginas.** A rota lê params, consome hooks e
  compõe os componentes reutilizáveis das features diretamente. Não crie `*-view.tsx` que apenas
  esconda a página atrás de um import.

- **Features não importam features.** Se `nodes` e `inventories` precisam da mesma coisa, ela sobe
  para `shared/`. Exceções vivas hoje: rotas compõem features livremente, e `nodes` importa o tipo
  `Reminder` e `reminderKeys` de `reminders` por causa do payload agregado de
  `GET /nodes/:id/details` — o endpoint é de node, mas carrega lembretes junto.
- **Sempre importe por alias `@/`**, caminho completo, inclusive dentro da própria feature. Não use
  `./` nem `../` — o único desvio disso foi corrigido.
- **`shared/` nunca importa de `features/`.**

### Fluxo de dados (siga essa cadeia inteira)

1. `types/<x>.types.ts` — tipos do contrato da API, com comentários explicando armadilhas do
   contrato (ex.: "`thumbnailUrl` só vem nas listas").
2. `services/apis/<verbo>-<recurso>.ts` — uma função `async` por endpoint, tipo de retorno
   explícito, usa `apiClient`, devolve `response.data`. Reexporte no `index.ts`.
3. `hooks/<x>.keys.ts` — árvore de query keys hierárquica com `as const`. Chaves aninhadas de
   propósito para que uma invalidação atinja os dependentes juntos.
4. `hooks/<x>.query-options.ts` — `queryOptions()` por consulta, com `enabled` guardando ids
   vazios. Componentes chamam `useQuery(xQueryOptions(id))`, não montam options inline.
5. `hooks/use-*-mutation.ts` — `useMutation` com `onSuccess` que faz `setQueryData` do resultado e
   invalida exatamente o que mudou. Comente _por que_ cada invalidação existe.
6. `app/<rota>.tsx` — consome os hooks e compõe a página; erro de API vira mensagem via
   `getApiErrorMessage(error)`. Blocos reutilizáveis continuam em `features/<x>/components/`.

Erros HTTP são normalizados no interceptor do `apiClient` (`normalizeApiError`); componentes nunca
inspecionam `error.response` na mão.

**Pull-to-refresh usa `usePullToRefresh`, nunca `query.isRefetching`.** `isRefetching` é estado da
entrada compartilhada do cache: duas telas que observam a mesma query key (Início e Locais observam
os filhos do mesmo inventário) acendem o indicador uma da outra. Como as tabs continuam montadas em
segundo plano e sem layout, o `RefreshControl` do RN não roda a animação de saída e o spinner fica
travado até o usuário tocar na tela.

## Testes

- **Todo teste mora em `__tests__/` dentro da pasta do código testado.** Nunca solto ao lado do
  fonte. `src/features/nodes/services/node-image-file.ts` →
  `src/features/nodes/services/__tests__/node-image-file.spec.ts`.
- Sufixo `.spec.ts`. Runner: `bun test` (`import { describe, expect, it } from 'bun:test'`).
- Dentro de `__tests__/` importe também por `@/` — nada de `../`.
- **Descrições em português**, descrevendo o comportamento de negócio, não o método:
  `it('remove espaços do título e aceita descrição vazia')`, não `it('should trim')`.
- Teste lógica pura: schemas Zod, query keys, transformações, comparação de versões. Não há
  runtime de testes de componente instalado — não escreva testes de render sem antes configurar
  `@testing-library/react-native`.

## Estilo

- Oxfmt: aspas simples, largura 100, `bracketSameLine`. Não formate na mão — rode `bun run format`.
- `function` nomeada para componentes e hooks exportados; arrow só para callbacks inline.
- Componentes: `PascalCase`. Arquivos: `kebab-case.ts(x)`. Props tipadas com `type XProps = {…}`
  declarado logo acima do componente.
- Estilo com `className` (Uniwind/Tailwind). Nada de `StyleSheet.create` novo. Cores e fontes saem
  dos tokens, nunca hex cru.
- **Tokens seguem o vocabulário do PanelUI** — que é o do shadcn mais alguns degraus
  (`bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`,
  `text-destructive`, `bg-surface`, `bg-overlay`, `rounded-lg`). Definidos em `src/global.css` e
  espelhados em JS por `src/shared/design/theme.ts` — os dois precisam andar juntos.
  - **As cores moram em `@variant light`/`@variant dark`, não em `@theme`.** O
    `panelui-native/theme.css` declara cada token como `unset` no `@theme` e dá o valor dentro de
    um `@variant`; um valor estático no nosso `@theme` perderia para o dele em runtime. Só fonte e
    `--radius-sheet` continuam em `@theme`.
  - O app é light-only, mas o Uniwind exige que **todo tema declare as mesmas variáveis** — por
    isso o bloco `dark` existe e repete o `light` linha por linha. Ao acrescentar um token, ponha
    nos dois ou o build quebra com "All themes must have the same variables".
  - Texto secundário tem três degraus: `muted-foreground` (rótulo) → `-2` (apagado) → `-3`
    (placeholder/ícone inativo).
  - Status tem três sufixos, na convenção do PanelUI: a cor crua é ícone/borda,
    `-foreground` é texto sobre o tom lavado e `-solid-foreground` é texto sobre a cor crua;
    `-soft` é fundo de Alert e `-subtle` fundo de Badge.
  - Fonte: uma família por peso (exigência do RN). O app escreve `font-sans*` e o PanelUI escreve
    `font-normal/medium/semibold/bold` — os dois conjuntos apontam para as mesmas faces. Trocar de
    fonte = editar só o bloco `@theme` do `global.css`.
  - **Sem sombras.** Elevação e separação vêm de borda (`border border-border`), nunca de
    `boxShadow`/`elevation`. Não reintroduza tokens de sombra. Vários componentes do PanelUI trazem
    `shadow-sm`/`shadow-lg` por dentro: os wrappers da casa passam `shadow-none` por `className`
    para desligar — mantenha isso ao envolver um componente novo.
- **A UI vem do `panelui-native`.** Não reescreva à mão o que a lib já tem — botão, campo, chip,
  sheet, dialog, spinner, skeleton, separador, empty state. O que existe em `shared/components/`
  são wrappers finos que só preservam a API do app (`label`, `icon`, `pending`) e mapeiam as
  variantes; a régua de tamanho da casa é um degrau acima da da lib.
  - Formulário: o `Input` já carrega rótulo, descrição e linha de erro — é o caso comum e não pede
    wrapper. `Field` entra só onde a forma não cabe nisso: controle com rótulo ao lado
    (`switch-field`) ou vários controles sob uma legenda (`chip-select-field`).
  - Overlays (Dialog, BottomSheet, Toast) se desenham no `PortalHost` que o `PanelUIProvider` monta
    em `app-providers`. Ele precisa ficar acima do navigator — abaixo, o sheet nasce atrás da tela
    nativa do stack e nunca aparece.
- Ícones: `lucide-react-native` via `AppIcon`. Os ícones do PanelUI são do `@hugeicons` e herdam a
  cor por contexto; o `AppIcon` não — passe `color` explícito ao pôr um dentro de um slot da lib.
- **Comentários explicam o porquê, não o quê** — e em português, como o resto do código. O padrão da
  casa é comentar decisões não óbvias de contrato e cache. Não comente o óbvio.
- Toda string voltada ao usuário é em pt-BR.

## Verificação

Rode antes de dar qualquer tarefa por concluída:

```bash
bun run verify   # oxlint + oxfmt --check + tsc --noEmit + bun test + expo-doctor
```

Nunca adicione dependência sem checar compatibilidade com o SDK 57 (`bunx expo install <pkg>`).

<!-- repo-hardening:start -->

## Verification

- Format: `bun run format:check`
- Lint: `bun run lint`
- Types: `bun run typecheck`
- Tests: `bun run test`
- Run: `bun run start`
- All: `bun run verify`

Lint/type scope: full

Work is only done when every check is green.
Do not disable a lint rule, or add ignore/noqa/any, to make a check pass.
Do not use `--no-verify`.
Do not change an existing test to accommodate a change.
If the same check fails three times, stop and report the obstacle.
<!-- repo-hardening:end -->
