# Distribuição

A branch `migration/swift-native` é de desenvolvimento. Não realizar merge na branch padrão, publicar na App Store, TestFlight ou Google Play, alterar produção ou habilitar custos adicionais sem autorização expressa do responsável.

Antes de uma distribuição autorizada, concluir os critérios de [paridade](docs/migration/FEATURE_PARITY.md) e [validação](docs/migration/VALIDATION.md), verificar identidade de assinatura, entitlements e integração com o backend e App Store Connect existentes. Teste de simulador não equivale à validação em aparelho físico.

A versão React Native/Expo permanece recuperável na master original. Android nativo será desenvolvido separadamente neste monorepo.
