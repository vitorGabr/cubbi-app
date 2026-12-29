# Cubbi — migração iOS nativa

Base de auditoria: `master` commit `3a6026e422b35d63a68b721da835755f186a8402`, versão Expo 2.0.6. Branch de integração `migration/swift-native`; nenhuma alteração na branch padrão. O repositório é um monorepo, com o aplicativo Expo ainda executável na raiz durante a transição, `apps/ios-native/` para iOS e `apps/android-native/` reservado para implementação Android futura. Contratos de API e regras de produto serão compartilhados por documentação/test fixtures, não por dependências de interface entre plataformas.

## Etapas e gates

1. Auditoria: mapear rotas, fontes de dados, integrações, segurança, persistência e testes. Registrar a baseline e contratos; conferir Swagger contra código.
2. Fundação: projeto Swift/Xcode, CI macOS standard, domínio, cliente HTTP, Keychain, sessão, banco GRDB, FTS e testes isolados.
3. Vertical slice: autenticação e onboarding reais, Home com dados locais, navegação, CRUD de ambientes/itens/pastas, busca e detalhes. Paridade requer testes reais, não apenas compilação.
4. Fluxos completos: imagens/câmera, catálogo IA, propriedades, insights, lembretes, empréstimos, compartilhamento/convites/pedidos/atividade, assistente, perfil/configurações, assinaturas/restore, deep links, atualização obrigatória e idiomas.
5. Segurança e compatibilidade: revogação de compartilhamento, troca de sessão, migração de usuário Expo, capacidades Apple, backend e push. Sem mudanças de produção sem autorização.
6. Testes, avaliação em simulador e dispositivo físico, revisão independente, correção de regressões. Não publicar na App Store/TestFlight e não integrar em `master` sem autorização.

## Orquestração

Tech Lead mantém os contratos e integra; agentes de arquitetura, dados, design, paridade, integrações, mídia e QA possuem arquivos exclusivos. A primeira onda usa auditoria somente leitura. Após contratos, cada implementação deve ter ownership explícito, testes e revisão. Fases incompletas permanecem claramente marcadas, sem placeholders disfarçados de funcionalidades.

## Verificação

Linux cloud não tem Xcode. Usar GitHub Actions macOS padrão apenas (repositório público), sem runners cobrados, secrets de produção, distribuição ou artefatos de dados pessoais. Testes simulador com fixtures de teste isoladas; nunca executar mutações em produção. Manter CI Expo e `bun run check`, não alterar seus arquivos. Verificar os runs e corrigir causas até verde. Acompanhar progresso em PROGRESS.md e a matriz em FEATURE_PARITY.md.

## Paridade da versão distribuída

A App Store brasileira confirma [Cubbi 2.0.7, 5 de dezembro](https://apps.apple.com/br/app/cubbi-organize-seus-itens/id6805230517), enquanto `master` e o código auditado são 2.0.6 (3a6026e, 23/out). A SHA exata usada no binário 2.0.7 não foi verificada; versões dos tips acessíveis não mostraram 2.0.7. É um gate separado de compatibilidade, não uma regressão da branch. Não afirmar paridade com release distribuído até comparar o código do build, validar instalação sobre versão anterior e restaurar assinatura. Versão de desenvolvimento iOS 2.0.8 é provisória, não publicação; confirmar versão e build no App Store Connect antes de release autorizada.
