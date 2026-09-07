# API — pendências

## GET /app/version

- [ ] Implementar endpoint público, sem exigir sessão, na API do Onde Tá.
- [ ] Retornar HTTP 200 com JSON no formato abaixo, sem envelope `data`.
- [ ] Permitir configurar Android e iOS independentemente.
- [ ] Usar `Cache-Control: no-store` para que a retirada de uma atualização obrigatória seja percebida na próxima consulta.
- [ ] Validar o contrato e testar os cenários de atualização descritos abaixo.

O aplicativo já consulta esse caminho usando a base `EXPO_PUBLIC_API_URL`. Não envia body,
query params nem a versão instalada: a comparação acontece no cliente. Cookies podem acompanhar
a requisição, mas não devem ser necessários. O endpoint ainda precisa ser implementado no backend.

### Resposta de exemplo

```json
{
  "android": {
    "latestVersion": "1.2.0",
    "required": false,
    "title": "Nova versão disponível",
    "message": "Atualize o Onde Tá para aproveitar as melhorias.",
    "storeUrl": "https://play.google.com/store/apps/details?id=com.ondeta"
  },
  "ios": {
    "latestVersion": "1.2.0",
    "required": true,
    "title": "Atualização necessária",
    "message": "Atualize o Onde Tá para continuar usando o aplicativo.",
    "storeUrl": "https://apps.apple.com/app/id6805230517"
  }
}
```

As versões são ilustrativas: publicar somente versões já disponíveis na respectiva loja.

| Campo            | Contrato                                                                                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `android`, `ios` | Objetos opcionais. Omitir o sistema desativa seu aviso; `{}` desativa ambos. Não enviar `null`.                                                                                  |
| `latestVersion`  | String obrigatória com versão numérica separada por pontos, como `1.2.0`; sem prefixo `v` ou sufixo de prerelease. Comparada com a versão nativa instalada, não com o ID de OTA. |
| `storeUrl`       | URL absoluta obrigatória da página do app na loja.                                                                                                                               |
| `required`       | Boolean opcional, padrão `false`. Se `true`, o modal não permite dispensar.                                                                                                      |
| `title`          | String opcional e não vazia, em pt-BR. Padrão: `Nova versão disponível`.                                                                                                         |
| `message`        | String opcional e não vazia, em pt-BR. Padrão: `Atualize o Onde Tá para continuar com tudo funcionando redondo.`                                                                 |

### Comportamento já implementado no app

- Consulta em Android/iOS quando o gate é montado após carregar a sessão; web não consulta.
- Consulta novamente ao voltar ao primeiro plano ou recuperar a conexão, via TanStack Query.
- Mostra o aviso somente se a versão da plataforma for maior que a instalada.
- Atualização opcional dispensada fica oculta para aquela versão; uma obrigatória ignora a dispensa.
- HTTP 404/500, falha de rede ou resposta inválida não bloqueiam o uso. Não há retry automático da requisição; uma nova montagem, reconexão ou retorno ao primeiro plano permite consultar novamente.
- Se uma nova consulta falhar, não exibe exigência antiga que esteja no cache.
- A omissão de um sistema é válida. Um bloco malformado invalida o payload inteiro.

### Cenários para validar com o backend

- [ ] Versão igual ou inferior: nenhum aviso.
- [ ] Versão superior opcional: permite atualizar ou dispensar.
- [ ] Versão superior obrigatória: não permite dispensar, mesmo que já tenha dispensado essa versão como opcional.
- [ ] Android e iOS com versões e obrigatoriedade diferentes.
- [ ] Resposta `{}` remove qualquer aviso após nova consulta.
- [ ] Endpoint indisponível não impede entrar e usar o app.

O bloqueio obrigatório é uma regra de interface; não substitui uma política de compatibilidade
no backend caso versões antigas precisem ser recusadas pelo servidor.
