# Localização nativa — PT-BR / EN / ES

## Recursos e verificação

- `App/Resources/{pt-BR,en,es}.lproj/Localizable.strings`: 768 chaves por idioma, incluindo os textos estáticos de SwiftUI, textos auxiliares e templates de interpolação. Os textos iguais no catálogo Expo reaproveitam a tradução de `src/shared/i18n/locales`; novos textos foram traduzidos sem mudar sua intenção. Textos que já usam escolhas explícitas de idioma estão representados também; o recurso não substitui seu mecanismo por si só.
- `DesignSystem.strings`, `InfoPlist.strings` e `Media.strings` continuam em suas próprias tabelas. Não renomear ou duplicar os recursos de mídia já entregues.
- Rodar `python3 apps/ios-native/scripts/verify-localization.py` na raiz ou `python3 scripts/verify-localization.py` no app. Verifica sintaxe das entradas, duplicatas, igualdade das chaves, placeholders nomeados/printf e cobertura dos literais estáticos diretamente usados nas chamadas SwiftUI/Foundation. O verificador não é um compilador Swift.
- Confirmar no macOS `plutil -lint App/Resources/{pt-BR,en,es}.lproj/Localizable.strings`, integração do XcodeGen e empacotamento das três localizações no build.

## Cobertura e limites

- Literais diretos `Text("…")`, `Button("…")`, `Label("…", systemImage: …)`, títulos, diálogos, acessibilidade e `String(localized: "…")` têm chaves. Chaves auxiliares incluem textos de perfil, onboarding, erros, mídia, assinatura, empréstimos, compartilhamento, lembretes e propriedades.
- Interpolação: os templates de `Int` usam `%lld` e os de `String`/data formatada usam `%@` (iOS 64 bits). Foram incluídos contadores, mensagens de empréstimo e localização, atividade compartilhada, lembretes, preço e período. Confirmar as chaves extraídas pelo Xcode para interpolação formatada, o literal `%%` na promoção e os placeholders numéricos. A verificação possui templates, mas não comprova que SwiftUI os seleciona em runtime.
- Contagens de singular/plural ainda refletem a apresentação Swift atual. O tile da Home separa zero (`Nenhum item`), singular (`1 item`) e múltiplos (`%lld itens`); o contador de busca ainda deve ser validado com 0 e 1. O verificador não captura NavigationLink, por isso foram incluídas suas novas chaves manualmente. `Mover para %@` preserva o título de destino como dado, e `Emprestado para %@`, `Emprestado por %@`, `Devolução: %@` permanecem templates já existentes. Confirmar encaminhamento do bundle para texto produzido por ternários na tela compartilhada. Para paridade gramatical completa, usar categorias de plural em String Catalog ou `.stringsdict` derivadas de `*_one`/`*_other` originais, não concatenar o número e um substantivo fixo.
- Strings construídas previamente não se tornam localizáveis ao passar por `Text(String)`. Exemplos:
  - `AuthFlowView.Slide`: revisado para `LocalizedStringKey`, preserva a seleção da língua via SwiftUI; as imagens e exemplos são localizados por chaves de interface.
  - `InventorySearchView`: resultados calculados via ternário, incluindo o estado de carregados. Localizar todas as alternativas, preservando o contador.
  - `InventoryLoanStatusView`, `LoansHomeView` e `ShareDetailView`: rótulo e status retornados por ternário; localizar os dois lados.
  - `PropertyPresentation` e `ReminderPresentation`: formatam valores, datas, unidades e estado; passar contexto de idioma para as funções e separar dado de usuário de rótulo.
  - `SubscriptionView`: título/descrição de plano e CTA são String, com períodos literais `/ano` e `/mês`; localizar os sufixos antes de interpolar. Preço real da loja permanece como entregue pela StoreKit/RevenueCat. Traduzir o status do plano, não o identificador.
  - `MediaText`: possui tabela `Media` e placeholders `{{name}}`; sua consulta já usa o helper de bundle selecionado.
  - `CubbiDesignStrings`: já usa o helper para a tabela `DesignSystem`.
  - `CubbiMediaError` e outros erros/propriedades computadas: não traduzir valores vindos do servidor ou dados privados; traduzir somente mensagens de interface conhecidas no ponto de apresentação.
- Textos de sistema (por exemplo, diálogo de autorização Apple, permissões de câmera, notificações do sistema) são controlados pelo idioma iOS. `InfoPlist.strings` localiza o que o app fornece; não prometer que a preferência interna altera o idioma da interface do sistema.

## Preferência de idioma dentro do app

`App/Localization/CubbiLocalization.swift` implementa um contexto de localização imutável, derivado da preferência persistida em `NativePreferenceKeys.language` e resolvido por `LanguagePreference.resolved()`. Ele contém `Locale(identifier: …)` e o bundle daquela localização, obtido por `Bundle.main.path(forResource: language.rawValue, ofType: "lproj")` e `Bundle(path: …)`, com fallback explícito para PT-BR. `CubbiLocalization.text(_:)` usa o overload com `bundle:` e `locale:` no ponto de renderização ou função de apresentação, preservando `String.LocalizationValue` para os templates. `CubbiLocalization.table(_:table:fallback:)` informa o mesmo bundle e a tabela correta a `NSLocalizedString`. Foram substituídas as consultas nas fontes congeladas; o helper já é usado por `MediaText`, `CubbiDesignStrings` e os erros de mídia. Não gravar `AppleLanguages`, não fazer swizzling de `Bundle.main`, não trocar a linguagem global do processo.

A raiz deve continuar aplicando `.environment(\.locale, preferences.locale)` para APIs SwiftUI baseadas em `LocalizedStringKey`, e passar o contexto aos view models que produzem String localizada antes da renderização. Prefira armazenar códigos/estado de erro e traduzir ao exibir, para que uma alteração de idioma também atualize uma tela que já está aberta. A interface usa idioma resolvido; API recebe o mesmo `Accept-Language` e o fuso horário detectado. Não traduzir nomes de objetos/pessoas criados por usuários.

## Validação de aceitação

- Abrir os mesmos fluxos em PT-BR, EN e ES: login/OTP/onboarding, Home/busca, criar/mover/excluir, fotos/câmera, lembretes, detalhes, compartilhamento/convites, empréstimos, assistente, assinatura e perfil.
- Mudar idiomas sem reiniciar a tela. Verificar texto de controles, estado de erro já visível, menu, navegação, sheets, datas, unidades e acessibilidade.
- Validar strings interpoladas com nomes contendo acentos, aspas e %; 0, 1 e vários itens; data e horário; preço real da loja e descontos; mensagens compartilhadas externamente.
- Confirmar que a alteração do idioma não muda preços, contratos, ID de plano, títulos gravados por usuários nem informações de conta.
- A cobertura estática da onda 3 foi verificada em 768 chaves × 3 idiomas (2.304 entradas), 475 literais Swift estáticos diretos, incluindo 27 novas chaves por idioma (25 detectadas, a ação de navegação `Ver todos` e o template `Mover para %@` adicionados manualmente); a checagem de placeholders passou. As consultas Foundation congeladas foram substituídas. A seleção de bundle/locale em todas as origens de String (inclusive ternários e mensagens armazenadas), plurais e confirmação visual em simulador/dispositivo **não estão validadas**.
