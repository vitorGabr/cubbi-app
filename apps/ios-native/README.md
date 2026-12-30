# Cubbi iOS nativo

Este app é a implementação iOS nativa do monorepo. A branch `migration/swift-native` é de desenvolvimento e não deve ser publicada. A implementação Expo legada permanece apenas na master original; Android nativo será desenvolvido em `apps/android-native`.

## Desenvolvimento

Requer macOS, Xcode estável (Swift 6.1+), XcodeGen 2.49.1 e Python 3. Deployment iOS 16.4. A capacidade de debug de Apple Sign-In, domínios e push depende da identidade e provisioning existentes.

```sh
cd apps/ios-native
python3 -m pip install Pillow==13.0.0
python3 scripts/prepare-assets.py
xcodegen generate --spec project.yml
open Cubbi.xcodeproj
```

O `CubbiCore` usa GRDB 7.12.1. Rode `swift test --package-path CubbiCore` no macOS para testes de unidade/integração isolados; teste do app no Xcode com scheme Cubbi e simulador. Não execute mutações em produção para testar. `Config/Local.xcconfig` (ignorado pelo Git, opcional) permite configurar o backend de teste. Para URL em xcconfig, escape a barra dupla: `CUBBI_API_URL = https:/$()/staging.example.com`. O CI usa o runner macOS padrão sem signing, credentials ou distribuição.

Os recursos gráficos são gerados a partir dos assets originais do monorepo; não os duplique manualmente. Não adicione chaves privadas, perfis de provisioning ou tokens no Git. A configuração Release precisa ser verificada contra o backend, TeamID e App Store Connect existentes antes de qualquer distribuição autorizada.

Estado e critérios: [documentação da migração](../../docs/migration/PROGRESS.md), [paridade](../../docs/migration/FEATURE_PARITY.md). Não confundir o código em progresso com o aplicativo pronto para release.

A versão 2.0.8 no projeto nativo é exclusivamente de desenvolvimento, superior à versão pública 2.0.7; número de build, TeamID, entitlements, chave pública iOS RevenueCat e produto App Store devem ser conferidos antes de qualquer publicação autorizada. `REVENUECAT_API_KEY` é configurável via Local.xcconfig (não há chave de produção em Git); a ausência dessa chave desabilita operações da loja de forma explícita, sem simular compras.
