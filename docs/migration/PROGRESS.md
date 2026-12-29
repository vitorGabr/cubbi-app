# Progresso da migração

## 2026-12-29 — Baseline e auditoria inicial

- Branch `migration/swift-native` criada a partir de `3a6026e`, RN e master preservados.
- Orquestração: Tech Lead + auditorias independentes de arquitetura/dados, funcionalidades, integrações, mídia/QA. Overrides Astra solicitados retornaram não suportado neste executor; fallback para agentes disponíveis.
- Ambiente cloud Linux; sem Xcode ou Swift local identificados. GitHub público e runners padrão macOS gratuitos confirmados. CI nativo ainda não criado.
- Documentação inicial das 43 áreas de paridade, decisões, métricas e contratos. Sem implementação; sem builds/testes nativos; paridade verificada 0/43.
- Próximo: revisar auditorias e congelar contratos básicos, implementar fundação + testes, macOS CI e fluxo vertical de dados/autenticação.
- Bloqueios: push protocolo Expo; Swagger desatualizado; ausência de API de delta/offline-write; credenciais/entitlements e performance física não verificados. Não publicar produção nem modificar backend.
- Auditoria aprofundada dos contratos de Better Auth 1.7.12, SSE AI SDK, imagem assinada, RevenueCat e iOS mínimo 16.4 concluída. Os detalhes estão em ARCHITECTURE.md; 64 arquivos de testes RN inventariados, não executados. Verificação de compatibilidade Expo push broker ainda não autorizada/validada.
