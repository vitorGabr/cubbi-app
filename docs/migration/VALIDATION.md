# Validação em staging, iPhone e preparação para release (sem publicação)

> Escopo atualizado em 29/12/2026: o autor autorizou a remoção do React Native/Expo da branch de migração. A master original (commit `3a6026e422b35d63a68b721da835755f186a8402`) permanece intacta; referências a `src/` e ao Expo nestes documentos são históricas. Android nativo permanece reservado, não compilável nesta branch. Os assets e contratos compartilhados foram preservados.

**Estado:** código consolidado em `migration/swift-native`, PRs #21, #25 e #24, merge funcional mais recente `eebed0f56506d344d44a7b2c2caf08d2f876bd1f`. [CI nativo verde 52701604455](https://github.com/vitorGabr/cubbi-app/actions/runs/52701604455): 153 Core e 9 casos UI únicos aceitos no resultado final, com repetição da suíte após falha inicial de digitação parcial em CRUD. Os testes usam fixtures sintéticas em DEBUG e loopback; nenhum dado/conta de produção. A build nativa 2.0.8 é provisória e não foi distribuída; a baseline Expo é 2.0.6 e a versão pública 2.0.7 ainda precisa de comparação do SHA exato.

## Dados necessários para os próximos gates

- **Release anterior:** SHA/fonte da build Expo 2.0.7 existente, TeamID/app identifier/capabilities atuais, para comparar compatibilidade e testar atualização com dados de uma conta de teste.
- **Staging isolado:** URL do backend e duas contas de teste (proprietário e membro), autenticação Better Auth, serviços de foto/IA e integração RevenueCat de teste, sem dados pessoais reais. Não reutilizar base de produção. Se não houver ambiente de staging, solicitar decisão antes de criar ou modificar serviço/backend. Qualquer teste de banco potencialmente destrutivo exige banco descartável com egress restrito.
- **Apple/Google:** configuração de sign-in para app, domínio e callbacks reais de staging; provisionamento de desenvolvimento para um iPhone autorizado. Não gerar/revogar credenciais nem alterar App Store Connect sem autorização. Não enviar segredos no chat/Git; usar armazenamento aprovado ou arquivo local ignorado.
- **RevenueCat:** SDK nativo configurado conforme `apps/ios-native/README.md`, chave pública iOS e produtos de sandbox/teste. Validar entitlement do mesmo usuário, restauração, cancelamento e reconciliação de compra ambígua. Nunca comprar no ambiente real para simular teste.
- **Push:** APNs/Expo e credenciais existentes, TeamID, identificação de instalação e compatibilidade com token esperado pelo backend. A implementação opcional permanece desabilitada até executar o roteiro em `apps/ios-native/PUSH-COMPATIBILITY.md` em um iPhone com instalação/atualização, logout/troca de conta e revogação. Não mudar backend de produção.

## Execução em ambiente de desenvolvimento

A partir de clone da branch de migração, seguir o [README nativo](../../apps/ios-native/README.md) para gerar projeto Xcode e assets. No Mac, selecionar conta de desenvolvimento e destino iPhone físico autorizado; no CI standard o simulador utiliza assinatura ad hoc, que não instala no iPhone físico. TestFlight/App Store **não autorizados**, mesmo que o build esteja pronto para análise. A configuração de staging deve ser local/ignorada e nunca ir ao repositório.

## Checklist de validação dirigida

1. Instalação nova e upgrade de Expo 2.0.7 com conta de teste: onboarding, preservação de dados, logout e login, migração de sessão e restauração; reabrir offline e com conexão.
2. Email/OTP, Google e Apple reais de staging, deep links/convites, cancelamento e erro de rede; sessão de A nunca aparece em B.
3. Home local-first, ambientes/itens/pastas, criar/editar/mover/excluir, FTS, propriedades, histórico, lembretes e retenção de seleção. Validar cache local após restart. Escrita offline continua conservadora até contrato com idempotência e conflitos — não inventar garantias.
4. Câmera e galeria física, imagem e rotação, compressão, preview/expiração, catálogo por fotografia, propriedades e assistente streaming no ambiente de teste.
5. Compartilhamento proprietário/membro, convites e QR/WhatsApp, solicitações, revogação, empréstimos e devoluções em duas contas; remover/expirar acesso durante navegação e verificar nenhum dado residual.
6. RevenueCat sandbox, cancelamento/restore, API de assinatura, login/logout e usuário correto. Push de teste físico somente após comprovação de compatibilidade e revisão do isolamento.
7. Configurações, tema claro/escuro, PT-BR/en/es, Dynamic Type, VoiceOver, Reduce Motion, 44pt, gestos de voltar, navegação e comparação visual com app distribuído.
8. Desempenho em Release e aparelho físico: seguir [PHYSICAL_PERFORMANCE.md](PHYSICAL_PERFORMANCE.md); registrar modelo, versão iOS, memória, condição fria/quente e offline/online; não usar host/simulador como comparação de FPS/memória.

## Critério de fechamento

Revisar cada linha F01–F43 em [FEATURE_PARITY.md](FEATURE_PARITY.md), com evidência da condição completa. O CI nativo comprova composição e cenários isolados, não a equivalência integral do serviço ou a compatibilidade do upgrade. Registrar exceções e pedir aprovação explícita antes de declarar paridade completa. A última revisão independente não identificou achados de severidade alta no escopo revisado, mas validação física e integrações reais ainda são necessárias.
