# Push nativo e compatibilidade com o serviço Expo — contrato opt-in

## O que foi conferido

No código React Native preservado, `app.config.ts` define bundle iOS `com.ondeta` e EAS project ID `8bbad51b-65e6-4f3f-9212-019d0e81a167`. A dependência travada em `bun.lock` é `expo-notifications@58.1.6`; `src/features/reminders/services/push-notifications.ts` chama `getExpoPushTokenAsync({ projectId })`, enquanto `register-push-device.ts` envia ao backend `{token, platform, locale}` em `POST /me/push-devices`. O Swagger identifica somente Expo/Exponent Push Tokens nesse campo; não aceita token APNs puro.

Foi inspecionado o código distribuído do [SDK Expo Notifications 58.1.6](https://registry.npmjs.org/expo-notifications/-/expo-notifications-58.1.6.tgz), especialmente `src/getExpoPushTokenAsync.ts`, `src/utils/updateDevicePushTokenAsync.ts`, `ios/ExpoNotifications/Notifications/NotificationsAppDelegateSubscriber.swift` e `ios/ExpoNotifications/ServerRegistration/ServerRegistrationModule.swift`. Ele converte o token APNs para hex minúsculo, usa o UUID da instalação persistido e faz a requisição abaixo. Também foi conferido o [Expo Application 58.1.2](https://registry.npmjs.org/expo-application/-/expo-application-58.1.2.tgz), que lê `aps-environment` do provisioning profile.

```text
POST https://exp.host/--/api/v2/push/getExpoPushToken
Content-Type: application/json
{
  "type": "apns",
  "deviceId": "<installation UUID lowercase>",
  "development": true | false,
  "appId": "com.ondeta",
  "deviceToken": "<APNs token in lowercase hex>",
  "projectId": "8bbad51b-65e6-4f3f-9212-019d0e81a167"
}
Response: {"data":{"expoPushToken":"ExpoPushToken[...]"}}
```

Essa URL foi derivada da implementação do SDK travado, não de um contrato público independente e estável do broker. O cliente nativo usa apenas Swift/Foundation + UserNotifications, sem instalar Expo JS/RN SDK. A rota possui transporte explícito, HTTPS fixo, sem cookies Cubbi, usuário ou credenciais de autenticação enviadas ao broker, sem redirecionamentos. Token inválido e resposta não confirmada não avançam para o backend. No teste de contrato, o transporte é inteiramente injetado e não há chamada externa.

## Segurança do opt-in e comportamento

- `ExpoPushCompatibility` exige configuração explicitamente habilitada, iPhone físico, bundle/project exatos, Team ID explícito de 10 caracteres e ambiente APNs explícito.
- Quando existe `embedded.mobileprovision`, a implementação lê somente o plist e confere `aps-environment`, application identifier, TeamIdentifier e validade. O perfil lido não comprova por si só as entitlements efetivas do binário. A configuração só deve ser ligada após conferência do binário assinado.
- Quando não existe perfil embutido (por exemplo distribuição pela loja), apenas o ambiente `production` é aceito e é necessário o flag adicional de archive de produção verificado. Sem comprovação, fica desabilitado. Não inferir sandbox de `#if DEBUG` nem produção da ausência do arquivo.
- `Config/PushCompatibility.defaults.xcconfig` fixa compatibilidade e archive verificado em **NO**. Team e ambiente vazios. `Debug.xcconfig` e `Release.xcconfig` incluem os defaults antes do arquivo local. As chaves de `Info.plist` só refletem esses valores. O arquivo padrão `Cubbi.entitlements` não ganha `aps-environment` artificialmente.
- Nenhuma permissão é pedida enquanto opt-in estiver desabilitado. Estado `requiresExpoCompatibility` significa indisponível para produção, não sucesso.
- Identificador de instalação é compatível com a chave Expo `EXDeviceInstallationUUIDKey` (Keychain service = bundle ID; account e generic = bytes UTF-8). A implementação reutiliza somente UUID válido, incluindo fallback histórico de UserDefaults, sem ler sessão Expo. A chave não é removida para preservar possibilidade de rollback.
- O broker emite token no callback da APNs, em rotação de token, ao mudar idioma ou ao atualizar após 7 dias. Deduplicação em memória evita trabalho repetido para mesma conta/geração/token/idioma. A rotação usa o endpoint já identificado de emissão do token, não implementa outro endpoint de atualização sem necessidade. Reiniciar o app pode revalidar o registro.
- O serviço usa `POST /me/push-devices`, envia somente ExpoPushToken válido + plataforma iOS + idioma, confere que a resposta tem dispositivo UUID ativo e token igual. Guarda IDs no Keychain, limpa IDs anteriores conhecidos após rotação, e trata 404 ao remover um dispositivo como já removido.
- O fluxo opcional lê somente o ID do dispositivo Expo antigo do **usuário autenticado atual** (`onde-ta.push-device.<userId>`, serviço Expo SecureStore `app:no-auth`/legado `app`) para incluir na reconciliação. Não enumera chaves de outras contas nem remove credenciais Expo. Acesso real ao Keychain legado depende da mesma equipe/app ID e precisa de teste de upgrade.
- Antes de POST de registro, um marcador de resultado pendente no Keychain evita replay de escrita quando a resposta é ambígua. Se a resposta não puder ser confirmada (incluindo timeout/revogação concorrente), o marcador persiste e não se afirma que o registro foi removido. O serviço somente remove todos os IDs conhecidos; não existe endpoint de listagem de dispositivos comprovado no app atual para resolver um ID desconhecido. Esse caso precisa de recuperação administrativa/autorizada antes de reabilitar push, e não deve bloquear o uso do Cubbi sem notificações.
- Um marcador persistente de dono no Keychain é gravado antes de registrar/reconciliar dispositivo. Enquanto o registro do dono anterior não tiver sido revogado, outra conta não pode reusar esse dispositivo para push. No logout, o coordenador impede novos registros, aguarda operações em andamento e remove IDs conhecidos sob a sessão vigente; só remove a marca de dono quando a remoção foi confirmada. Se a sessão expirar sem rede ou a revogação falhar, não se alega sucesso.
- O delegate interrompe a recepção local ao sair/desativar e suprime banners foreground sem estado de registro backend confirmado. Background APNs pode ser exibido pelo sistema sem executar o delegate. Não é possível provar filtragem por conta em background se uma revogação não se confirmar ou se houver registro Expo antigo de outra conta que ainda não teve o ID identificado. O opt-in deve permanecer desligado até testes físicos de logout/troca/upgrade demonstrarem isolamento; se necessário, obter contrato backend de revogação/atribuição por conta.
- Um toque recebe apenas `nodeId`; a raiz deve verificar acesso ao nó pela API sob conta/geração atual antes de navegar, nunca confiar no conteúdo do push ou inventário antigo.

## Integração da raiz (sem habilitar produção)

1. No escopo autenticado e com geração pronta, e ao voltar ao foreground/alterar idioma:

   ```swift
   await notifications.activate(api: api, accountID: features.accountID,
                                generation: features.generation,
                                language: preferences.resolvedLanguage)
   ```

2. Antes de logout explícito, tentar revogar primeiro sob a conta ainda autenticada; registrar falha e **sempre encerrar a sessão local**, sem manter conta aberta por falha de push:

   ```swift
   do {
       try await notifications.revokeBeforeSignOut(
           api: api, accountID: features.accountID, generation: features.generation
       )
   } catch {
       // Apresentar aviso de revogação de notificações não confirmada.
   }
   await auth.signOut()
   ```

   A mesma precaução se aplica à exclusão da conta antes da perda de autenticação. A implementação do servidor de exclusão não foi inspecionada.

3. Ao perder sessão involuntariamente, chamar `notifications.deactivateWithoutRevocation()`. O marcador de dono permanece até revogação verificada; não apagar na troca de usuário. O estado `backendRegistrationConfirmed` significa emissão pelo broker e aceitação pelo backend, não significa entrega APNs testada.

## Antes de ativar em um iPhone

- Confirmar com a configuração App Store Connect/EAS já existente o Team ID, app ID, project ID e credencial APNs correta (não criar/rotacionar chaves nem alterar serviços sem autorização).
- Criar build de teste assinado e adicionar a entitlement APNs **real** do perfil correspondente; confirmar no artefato assinado com `codesign -d --entitlements :- <Cubbi.app>` e `security cms -D -i <embedded.mobileprovision>`. Não definir development por conveniência; comparar `application-identifier`, equipe, `aps-environment` e vencimento. Para distribuição da loja sem profile, verificar archive efetivamente assinado em production antes de preencher flag adicional.
- Somente no ambiente autorizado de validação, definir valores em configuração local: `CUBBI_PUSH_COMPATIBILITY_VERIFIED = YES`, `CUBBI_PUSH_TEAM_ID` real, `CUBBI_PUSH_APNS_ENVIRONMENT` confirmado. `CUBBI_PUSH_STORE_ARCHIVE_VERIFIED = YES` exclusivamente para archive de produção sem perfil embutido que passou a verificação.
- Instalar no iPhone real, autorizar notificações e conferir via logs redigidos/contagem de requisições (sem tokens, UUID de instalação, cookies ou user ID expostos) que broker retorna token válido e Cubbi confirma o registro.
- Testar atualização in-place desde RN: mesma equipe/bundle, mesma instalação UUID, reconciliação ID antigo, ausência de notificações duplicadas. Verificar logout RN anterior/contas antigas de modo controlado.
- Testar entrega real de um lembrete autorizado em foreground/background/app encerrado e toque para nó existente; simular permissão negada, token rotacionado, alteração de idioma, logout/relogin e troca de contas, rede perdida durante registro/revogação, revogação de compartilhamento e sessão expirada.
- Testar que o payload antigo não aparece após logout/troca, inclusive background. Se não houver garantia, manter recurso desabilitado e solicitar solução de contrato backend em ambiente controlado antes de publicar.
- Nenhum desses passos físicos, chamada viva ao broker, assinatura, publicação ou alteração em produção foi feito nesta etapa.

## Testes de contrato

`ExpoPushCompatibilityTests.swift` introduz sete casos isolados: bloqueio de configuração inválida e perfil; corpo/URL/headers exatos do broker; resposta inválida e erro HTTP; deduplicação, locale, rotação, legado e revogação; falha de revogação bloqueia outra conta; resposta ambígua não repete POST nem declara revogação; geração de sessão obsoleta não alcança broker. Todos usam transportes/identidades/Keychain fixtures. Não afirmar execução até CI macOS.
