# EAS Build para a POC

O [EAS Build](https://docs.expo.dev/build/introduction/) aceita projetos nativos. O vínculo EAS original permanece em `app.json` sob `expo`, usado como metadado pela CLI. O NitroUI lê os campos de raiz. Nenhum pacote Expo é necessário no runtime.

O perfil `preview` aponta para APK interno ou simulador iOS. O perfil `production` configura Android App Bundle e distribuição iOS de loja. Ambos usam as pastas nativas versionadas e a preparação do NitroUI em `postinstall`. Não há canal OTA, dev client, submissão automática ou etapa de publicação.

## Antes de solicitar um build

1. Validar `bun run verify`, os [builds nativos de release](https://nitro-ui.com/docs/builds) e a instalação em dispositivos de teste. Escolher uma imagem de build compatível com os SDKs e Xcode exigidos. Conferir acesso ao Bun durante a fase Xcode e a execução de `android/gradlew`.
2. Validar credenciais, assinatura de release com Gradle Kotlin DSL, configuração do esquema NitroUI e versionamento remoto com EAS. Não usar uma chave de debug em release. Se a automação padrão não atender, validar [etapas personalizadas](https://docs.expo.dev/custom-builds/get-started/).
3. A POC usa `com.ondeta.poc` nas duas plataformas para ficar isolada. Esse identificador não atualiza as lojas do Cubbi. Só alinhar os projetos nativos e metadados EAS com `com.ondeta` após validar a migração de dados, recursos, ícones, permissões e credenciais. Revisar as variáveis no ambiente EAS antes de habilitar o login.

A validação local do esquema de `eas.json` não executa os workers, a assinatura ou o envio às lojas. O comando `bun run build:preview` inicia um build remoto Android e não faz parte da verificação local.
