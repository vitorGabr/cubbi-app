# Fluxo de desenvolvimento com SpecFlow

O SpecFlow transforma uma ideia em uma mudança pequena, verificável e pronta para revisão:

```text
grill -> to-spec -> to-tickets (se necessário) -> spec-execution -> revisão humana -> merge
```

As skills estão versionadas em `.agents/skills/`. Depois de clonar ou atualizar o projeto, abra
uma nova tarefa do Codex para que ele descubra a instalação local.

## Preparação única do repositório

Antes da primeira execução de uma spec, invoque:

```text
$repo-hardening prepare este repositório para o SpecFlow
```

A skill inventaria formatação, lint, tipos, testes, hooks e CI, apresenta o que falta e pede sua
confirmação antes de alterar a infraestrutura. Ela também grava em `AGENTS.md` o bloco canônico de
verificação que `$spec-execution` exige.

## Uma feature do começo ao fim

### 1. Decidir antes de construir

```text
$grill docs Quero adicionar compartilhamento de locais entre usuários.
```

O `grill` faz uma pergunta por vez e confronta ambiguidades. O argumento `docs` também permite
consolidar o glossário do domínio em `CONTEXT.md` e oferecer ADRs quando houver decisões realmente
difíceis de reverter. Responda até a skill entregar o log de decisões.

Se a ideia já estiver completamente decidida e registrada na conversa, este passo pode ser pulado.

### 2. Publicar a especificação

Na mesma conversa que contém o log de decisões, invoque:

```text
$to-spec transforme as decisões acima em uma spec
```

Sem um issue tracker disponível, a saída durável fica em `docs/specs/<slug>.md`. O `to-spec` apenas
sintetiza decisões já tomadas; se ainda houver uma escolha relevante, volte ao `grill`.

### 3. Dividir somente quando não couber em um PR

Para uma spec pequena, pule esta etapa. Para uma mudança grande:

```text
$to-tickets docs/specs/<slug>.md
```

Isso cria tickets verticais, ordenados por dependência. Cada ticket deve resultar em um PR
independentemente revisável.

### 4. Implementar uma unidade de trabalho

Para uma spec pequena:

```text
$spec-execution docs/specs/<slug>.md
```

Para uma spec dividida, execute o ticket desbloqueado da fronteira:

```text
$spec-execution docs/tickets/<slug>/<ticket>.md
```

A execução fecha o escopo, usa TDD nos pontos de teste combinados, roda os comandos canônicos,
captura evidência observável quando houver interface e chama a revisão separada por padrões e por
aderência à spec. O fluxo prepara a mudança para revisão humana, mas nunca faz o merge.

## Atalhos úteis

- Não sabe em que etapa está: `$guide qual é o próximo passo para esta feature?`
- Quer trabalhar test-first sem uma spec completa: `$tdd implemente <comportamento>`
- Quer revisar uma mudança: `$code-review <branch, tag ou commit-base>`
- Precisa interromper o trabalho: `$session-handoff <foco da próxima sessão>`
- Quer ajustar apenas o vocabulário ou registrar uma decisão arquitetural: `$domain-modeling`

`$tdd` e `$code-review` normalmente são chamados por `$spec-execution`; não é necessário executá-los
manualmente no fluxo comum.

## Exemplo mínimo

```text
$grill docs Quero permitir fotografar vários objetos em sequência.
$to-spec transforme o log acima em uma spec local.
$spec-execution docs/specs/captura-em-sequencia.md
```

Use `$to-tickets` entre os dois últimos comandos apenas se a spec não puder ser entregue com
segurança em um único PR.

## Versão instalada

Esta integração usa o SpecFlow `0.9.19`, revisão
`6e31e227ccab6d7f00fddad38de31d1ac62082b3`. A origem e a licença estão em
`.agents/specflow/`.
