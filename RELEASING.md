# Como publicar o Onde Tá

Guia de release deste projeto. Assume que você nunca fez uma release aqui.

Pré-requisitos: `bun install` rodado e `bunx eas whoami` mostrando a conta `vitor-org`.

---

## 1. O fluxo normal, do início da task até a loja

### 1.1 Task

Abra uma branch por task a partir de `master`:

```bash
git checkout master && git pull --ff-only
git checkout -b feature/TASK-123
```

Abra o PR contra `master`. O workflow **Pull request** roda lint, formato, tipos e testes.
Nada entra em `master` sem esses quatro passando.

### 1.2 Merge em master

Todo merge em `master` dispara o workflow **Master**: a suíte roda de novo (um merge pode
quebrar o que nenhum dos dois lados quebrava sozinho) e, passando, publica um **OTA no canal
`staging`**. O QA recebe em minutos, sem build novo.

### 1.3 Abrir a release

Quando `master` estiver no ponto de virar versão:

```bash
bun run release:start 1.4.0
```

O script valida working tree limpa, branch `master` e sincronia com o remoto; bumpa
a constante `VERSION` no `app.config.ts`; cria e envia `release/1.4.0`.

O push da branch `release/*` dispara o workflow **Release**: qualidade → build de produção
Android → submit para a Play Store no track **interno**.

### 1.4 Promover na loja

O submit entra no track `internal`, nunca direto em produção. Promover é ação deliberada no
Google Play Console, com rollout percentual. Isso é o que impede um bug no pipeline de chegar a
100% dos usuários.

### 1.5 Marcar a versão

Depois que a versão estiver publicada, crie a tag — é dela que sai qualquer hotfix:

```bash
git checkout release/1.4.0 && git pull
git tag -a v1.4.0 -m "1.4.0"
git push origin v1.4.0
```

E traga a release de volta para `master`:

```bash
git checkout master && git merge --no-ff release/1.4.0 && git push
```

---

## 2. Subir só uma plataforma

O código é compartilhado, então a branch é compartilhada: **uma release branch por versão,
para as duas plataformas**. O que se separa é o job de build/submit, porque os ciclos são
diferentes:

|                     | Android              | iOS                         |
| ------------------- | -------------------- | --------------------------- |
| Tempo até o usuário | horas                | 1 a 3 dias (review)         |
| Controle de rollout | percentual gradual   | liberação manual pós-review |
| Custo de reverter   | baixo (halt rollout) | alto (nova submissão)       |

Os jobs `build_android` e `build_ios` dependem só do job de qualidade, então rodam em paralelo;
cada `submit` depende apenas do próprio build. O Android pode já estar na Play Store enquanto o
iOS ainda compila.

### Escolha explícita (preferida)

```bash
bunx eas workflow:run release.yml --input platform=android
bunx eas workflow:run release.yml --input platform=ios
bunx eas workflow:run release.yml --input platform=all
```

### Por push na release branch

Por push, o Android é **opt-out**: builda por padrão, a menos que a mensagem do commit traga a
tag de pulo.

```bash
git commit --allow-empty -m "release: 1.4.0 hotfix de layout [skip-android]"
git push
```

Opt-out e não opt-in de propósito: esquecer a tag gera trabalho extra, nunca uma release
incompleta que ninguém percebeu.

> **iOS hoje**: o job `build_ios` só roda por `workflow:run` com `platform=ios` ou `all`, porque
> ainda faltam `ios.bundleIdentifier` e as credenciais Apple. Quando existirem, troque o `if` do
> job pelo bloco comentado logo acima dele em `.eas/workflows/release.yml`, que aplica o mesmo
> opt-out do Android via `[skip-ios]`.

---

## 3. Quando OTA é permitido e quando não é

> **Regra do time:** OTA no canal `production` é exclusivamente para hotfix de JavaScript.
> Feature nova entra pela release branch e vira binário novo.

OTA não passa por review — ótimo para corrigir um bug crítico às 23h de sexta. Mas se virar o
caminho normal de entrega, você perde o rastro entre "o que está na loja" e "o que o usuário
está executando", e a loja pode tratar mudança substancial de comportamento sem review como
violação de política.

Em `staging` é o oposto: publique à vontade, é exatamente para isso que ele existe.

### O que protege o usuário: `runtimeVersion`

O app tem duas camadas: o binário nativo (na loja) e o bundle JavaScript (trocável por OTA).
Um bundle novo só é seguro se for compatível com o binário instalado.

Este projeto usa `runtimeVersion: { policy: 'fingerprint' }`. O fingerprint é um hash de tudo
que compõe a camada nativa — dependências com código nativo, plugins, permissões, `app.config`,
versão do SDK. Mudou qualquer coisa que exija binário novo, o hash muda e o
`expo-updates` **não entrega** o update aos binários antigos. O app continua rodando o bundle
embutido em vez de crashar procurando um módulo nativo inexistente.

Consequência prática: **se o fix toca em qualquer coisa nativa, não existe hotfix por OTA — é
release nova.**

Por isso **nada no `app.config.ts` pode depender de `EAS_BUILD_PROFILE`**: essa variável só existe
dentro do job de build. No `eas update` — local ou do workflow — ela some, o config resolve
diferente, o fingerprint muda e o update nunca chega ao aparelho. Foi o que aconteceu com o `name`,
que variava por perfil e hoje é fixo.

---

## 4. Hotfix

```bash
git fetch --tags
git checkout -b hotfix/1.4.1-crash-camera v1.4.0   # sai da TAG, nunca de master
# aplique o fix, só JavaScript
git push -u origin hotfix/1.4.1-crash-camera
```

Sair de `master` levaria junto código não-releasable — por isso a base é a tag da versão que
está em produção.

O push dispara o workflow **Hotfix OTA**: tipos e testes e, passando, publica na branch de
update `production`. Isso vai direto para usuários finais, sem review.

Depois, **porte o fix para `master`** (cherry-pick ou PR), senão a próxima release o perde.

---

## 5. Como reverter

**Android (binário):** no Play Console, pare o rollout (_halt rollout_) da release afetada. Os
usuários que ainda não receberam ficam na versão anterior.

**iOS (binário):** não há revert. Remova a versão da venda e submeta uma correção — o que
significa passar pelo review de novo.

**OTA:** se o problema veio de um update, republique o bundle bom:

```bash
bunx eas update:republish --branch production
```

É o caminho mais rápido para desfazer, e vale para as duas plataformas — desde que o problema
seja JavaScript.

---

## 6. Canais

Canal é propriedade **gravada no binário** no momento do build e nunca muda. Branch de update é
a linha de publicações no servidor da Expo. O mapeamento canal → branch é mutável, o que permite
apontar `staging` para outra branch de update sem rebuildar nada.

| Canal         | Perfil de build | Branch de update | Quem usa             | Publica automático em  |
| ------------- | --------------- | ---------------- | -------------------- | ---------------------- |
| `development` | `development`   | `development`    | dev, no dia a dia    | —                      |
| `staging`     | `preview`       | `staging`        | QA, PO, stakeholders | todo merge em `master` |
| `production`  | `production`    | `production`     | usuário final        | push em `hotfix/*`     |

```bash
bun run channel:list                    # ver canais e para onde apontam
bun run build:preview                   # APK de QA (instala por link, sem loja)
bun run update:staging "corrige X"      # OTA manual em staging
```
