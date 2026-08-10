# Contrato de API esperado pelo app "Onde Tá?"

Documento gerado a partir do código do app (Expo SDK 57 + Axios + TanStack Query) e
conferido contra `docs/swagger.json` (Onde Tá API 0.0.1, OpenAPI 3.1.1).
Descreve **tudo o que o front chama hoje**.

Base URL: `EXPO_PUBLIC_API_URL` (ex.: `http://192.168.0.10:3000`), sem prefixo de versão.

---

## 1. Transporte e autenticação

- Todas as respostas são JSON. O cliente envia `Accept: application/json` e timeout de **15s**.
- Autenticação por **cookie de sessão do Better Auth**:
  - **Web**: `withCredentials: true` — a API precisa de CORS com `Access-Control-Allow-Credentials: true` e origem explícita (não `*`).
  - **Nativo (iOS/Android)**: não há cookie jar; o app lê o cookie do `@better-auth/expo` e o envia manualmente no header `Cookie` de cada request.
- A API Better Auth precisa do plugin de servidor `@better-auth/expo` e confiar no esquema `ondetaapp://` (e em `exp://…` durante o desenvolvimento).

### Endpoints Better Auth usados (padrão da lib, listados para conferência)

| Método | Rota              | Usado em                                            |
| ------ | ----------------- | --------------------------------------------------- |
| POST   | `/sign-in/email`  | login por e-mail                                    |
| POST   | `/sign-up/email`  | cadastro (`name`, `email`, `password`)              |
| POST   | `/sign-in/social` | Google (`provider: "google"`, `callbackURL: "/"`)   |
| POST   | `/sign-out`       | sair                                                |
| GET    | `/get-session`    | sessão atual (polling/revalidação)                  |
| POST   | `/get-session`    | refresh quando a resposta traz `needsRefresh: true` |

A sessão precisa expor pelo menos `user.id`, `user.name`, `user.email` — o app usa `session.user.name` (saudação, inicial do avatar) e `session.user.email` (perfil).

Mensagens de erro do Better Auth que o app traduz por _substring_ (mantenha o texto em inglês):
`"invalid email or password"` e `"already exists"`.

---

## 2. Envelope de erro (obrigatório em todas as rotas de negócio)

O app só reconhece erros neste formato exato:

```jsonc
{
  "statusCode": 409,
  "code": "entry-has-children",
  "message": "Mensagem legível",
  "path": "/inventories/abc/entries/def",
  "timestamp": "2026-08-10T12:00:00.000Z",
  "details": [{ "field": "title", "message": "Obrigatório" }], // opcional
}
```

Regras: `statusCode` number, `code` string dentro da lista abaixo, `message`/`path`/`timestamp` strings, `details` opcional (array de `{ field?, message }`). **Se qualquer campo faltar ou o `code` for desconhecido, o app cai no fallback genérico e a mensagem específica se perde.**

### Códigos aceitos

`bad-request`, `conflict`, `entry-cannot-have-children`, `entry-cycle-detected`, `entry-has-children`, `entry-image-not-found`, `entry-image-upload-incomplete`, `forbidden`, `internal-server-error`, `invalid-entry-image`, `invalid-parent`, `inventory-entry-not-found`, `inventory-not-empty`, `inventory-not-found`, `not-found`, `request-error`, `unauthorized`, `validation-error`.

Códigos com mensagem própria na UI (ou seja, **precisam ser emitidos corretamente**):

| code                            | Quando a API deve emitir                               |
| ------------------------------- | ------------------------------------------------------ |
| `inventory-not-empty`           | DELETE de inventário que ainda tem entries             |
| `entry-has-children`            | DELETE de entry que ainda guarda outras                |
| `entry-cannot-have-children`    | move para um destino com `isContainer: false`          |
| `entry-cycle-detected`          | move de uma entry para dentro dela mesma/descendente   |
| `invalid-entry-image`           | mimeType fora da lista ou tamanho fora do limite       |
| `entry-image-upload-incomplete` | `complete` chamado sem o objeto ter chegado no storage |
| `forbidden`                     | recurso de outro usuário                               |
| `unauthorized`                  | 401 — o app mostra "sua sessão expirou"                |
| `validation-error`              | payload inválido                                       |

---

## 3. Inventários

Modelo `Inventory`:

```ts
{
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}
```

`createdAt`/`updatedAt` em ISO 8601 (o app faz `new Date(valor)`).

| Método | Rota                        | Body                                              | Resposta                                               |
| ------ | --------------------------- | ------------------------------------------------- | ------------------------------------------------------ |
| GET    | `/inventories`              | —                                                 | `Inventory[]` (array puro, **sem envelope/paginação**) |
| GET    | `/inventories/:inventoryId` | —                                                 | `Inventory`                                            |
| POST   | `/inventories`              | `{ name: string; description?: string \| null }`  | `Inventory` criado                                     |
| PATCH  | `/inventories/:inventoryId` | `{ name?: string; description?: string \| null }` | `Inventory` atualizado                                 |
| DELETE | `/inventories/:inventoryId` | —                                                 | corpo ignorado (204 serve)                             |

Validação aplicada no cliente (espelhe no servidor): `name` 1–100 chars (trim); `description` até 500 chars, string vazia é enviada como `null`.

---

## 4. Entries (itens, locais e pastas)

Modelo `InventoryEntry` (detalhe) e `InventoryEntryListItem` (listagem/busca):

```ts
{
  id: string;
  inventoryId: string;
  parentId: string | null;
  kind: 'item' | 'location' | 'folder';
  title: string;
  description: string | null;
  isContainer: boolean;
  metadata: { icon?: string } & Record<string, unknown>;
  childrenCount: number;
  createdAt: string;
  updatedAt: string;
  thumbnailUrl: string | null; // SOMENTE nas listagens e na busca
}
```

| Método | Rota                                              | Body / Query                                                                                                        | Resposta                                                             |
| ------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| GET    | `/inventories/:inventoryId/entries`               | query `parent-id` (**kebab-case**), **ausente = filhos da raiz**; `recursive` (boolean)                             | `InventoryEntryListItem[]`                                           |
| GET    | `/inventories/:inventoryId/entries/search`        | query `q` (1–200, obrigatório), `limit` (1–100, default 50), `offset` (default 0)                                   | `{ data: InventoryEntryListItem[]; meta: { total; limit; offset } }` |
| GET    | `/inventories/:inventoryId/entries/:entryId`      | —                                                                                                                   | `InventoryEntry`                                                     |
| POST   | `/inventories/:inventoryId/entries`               | `{ parentId?: string \| null; kind; title; description?: string \| null; isContainer: boolean; metadata?: object }` | entry criada                                                         |
| PATCH  | `/inventories/:inventoryId/entries/:entryId`      | `Partial<{ kind, title, description, isContainer, metadata }>`                                                      | entry atualizada                                                     |
| DELETE | `/inventories/:inventoryId/entries/:entryId`      | —                                                                                                                   | corpo ignorado                                                       |
| POST   | `/inventories/:inventoryId/entries/:entryId/move` | `{ parentId: string \| null }` (`null` = mover para a raiz)                                                         | entry atualizada                                                     |
| GET    | `/inventories/:inventoryId/entries/:entryId/path` | —                                                                                                                   | `{ id: string; title: string }[]`                                    |

Detalhes importantes:

- **`parent-id` ausente ≠ "todas as entries"**: significa raiz (`parentId IS NULL`). O app depende disso para montar a home e a navegação por cômodos.
- **`/path`** retorna os ancestrais em ordem **da raiz até a entry** (o app usa como breadcrumb e descarta o último elemento quando `includeCurrent={false}`).
- **`thumbnailUrl`** existe só em `InventoryEntryListItem` (listagem e busca) — evita N+1 em imagens. No detalhe, as fotos vêm de `GET /entries/:id/images`. Se for URL assinada, precisa de validade compatível com o cache do app.
- **`childrenCount`** é a contagem de filhos diretos; o app usa direto no rótulo "N itens" do detalhe, sem contar o array carregado.
- **`metadata.icon`** é lido pela grade de cômodos quando bate com um ícone conhecido do app (`isAppIconName`); senão o ícone é adivinhado pelo título. Nada no app **escreve** esse campo ainda.
- Validação do cliente: `title` 1–200 chars; `description` até 2000 chars (vazio → `null`); `kind` no enum; `isContainer` boolean.
- Regra de UI: ao escolher `kind` diferente de `item`, o app força `isContainer: true`. O servidor deve aceitar `item` com `isContainer: true` (item que guarda outros) e não inferir sozinho.

---

## 5. Imagens de entry (upload em 3 etapas)

Modelos:

```ts
type EntryImage = {
  id: string;
  entryId: string;
  mimeType: 'image/avif' | 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  position: number;
  url: string;
  urlExpiresAt: string;
  createdAt: string;
};

type EntryImageUpload = {
  imageId: string;
  uploadUrl: string;
  method: 'PUT';
  headers: { 'Content-Type': EntryImageMimeType };
  expiresAt: string;
};
```

| #   | Método | Rota                                                                  | Body                      | Resposta           |
| --- | ------ | --------------------------------------------------------------------- | ------------------------- | ------------------ |
| —   | GET    | `/inventories/:inventoryId/entries/:entryId/images`                   | —                         | `EntryImage[]`     |
| 1   | POST   | `/inventories/:inventoryId/entries/:entryId/images/uploads`           | `{ mimeType, sizeBytes }` | `EntryImageUpload` |
| 2   | PUT    | `uploadUrl` (storage, fora da API)                                    | binário                   | 2xx                |
| 3   | POST   | `/inventories/:inventoryId/entries/:entryId/images/:imageId/complete` | `{ position: number }`    | `EntryImage`       |
| —   | DELETE | `/inventories/:inventoryId/entries/:entryId/images/:imageId`          | —                         | corpo ignorado     |

Comportamento do app no upload:

- A imagem é **sempre reprocessada para JPEG** antes de subir (`expo-image-manipulator`: lado maior ≤ 1600px, qualidade 0.7). Portanto o passo 1 manda `mimeType: "image/jpeg"` na prática, mesmo que o usuário escolha PNG/HEIC.
- Limite de tamanho validado no cliente: **> 0 e ≤ 10 MB**. O servidor deve rejeitar acima disso com `invalid-entry-image`.
- O PUT usa exatamente os `headers` devolvidos no passo 1 — se o storage exigir mais headers assinados (ex.: `x-amz-*`), eles precisam vir nesse objeto.
- Se o PUT falhar, o app aborta com `entry-image-upload-incomplete` e **não chama o `complete`** — a API precisa lidar com registros órfãos (TTL/limpeza).
- `position` é sempre `0` hoje (o app só exibe `images[0]` como hero). Reordenação ainda não existe no front.
- O app **não renova a URL** com base em `urlExpiresAt`; a listagem de imagens fica em cache por 10 minutos. URLs assinadas com validade menor que isso vão quebrar a exibição.

---

## 6. Estado das lacunas anteriores

Resolvido na API e já consumido pelo app:

- ✅ **Busca no servidor** — `GET /entries/search?q=&limit=&offset=`. A varredura da árvore no cliente foi removida (`inventory-entry-tree.ts` deletado).
- ✅ **`recursive=true`** em `GET /entries` (disponível no client, sem uso na UI hoje).
- ✅ **`childrenCount`** em toda entry.
- ✅ **`metadata.icon`** com contrato definido.

Ainda em aberto:

1. **Paginação só existe na busca.** `/inventories`, `/entries` e `/images` continuam array puro. Enquanto os inventários e os filhos de um local couberem numa tela, tudo bem; se isso mudar, é um contrato novo.
2. **Ordenação não é especificada** em nenhuma listagem — o app exibe na ordem recebida e mostra "atualizado há X" nos cards. Sugestão de padrão no servidor: `updatedAt DESC` para entries, `name ASC` para inventários.
3. **Nenhuma tela escreve `metadata.icon`** — falta um seletor de ícone no formulário para o campo deixar de ser só leitura.
4. **Semântica do DELETE**: o app conta com falha (`inventory-not-empty` / `entry-has-children`, ambos mapeados para 409 no swagger) em vez de cascade. Confirmado no swagger pelos códigos 409, mas vale garantir que o comportamento é esse mesmo.
5. **Limpeza de uploads órfãos** (o app não chama `complete` quando o PUT falha) e **expiração** de `url`/`thumbnailUrl` compatível com o cache de 10 min do app.
6. **`limit` da busca**: o app usa o default (50) e exibe `meta.total` junto de quantos vieram. Não há paginação incremental na tela ainda.
