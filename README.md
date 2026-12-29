# Cubbi com NitroUI

A branch `poc/cubbi-nitroui` substitui a aplicação Expo por uma demonstração nativa. O app completo continua no histórico em `7794259ac1f016af58db8f2544acaa7f9c44467c`. Não instale a POC por cima de uma instalação real.

## Rodar

Use Bun 1.4.4. Consulte os [pré-requisitos do NitroUI](https://nitro-ui.com/docs/installation) e o [roteiro de iOS e PeachSim](IOS-TEST.md). Para Android, configure JDK 17, SDK 36, NDK 29.0.14206865, CMake 3.22.1, Ninja, Python 3 e um emulador de 64 bits, API 26 ou superior.

```sh
bun install --frozen-lockfile
bun run verify
bun run start
```

No servidor, pressione `a` para Android ou `i` para iOS em um Mac. A instalação gera os arquivos nativos em `.nitro` e a configuração pública da API. O comando `verify` executa lint, formatação, tipos, testes e bundles JS de release para ambas as plataformas. A compilação nativa é uma etapa separada.

## Roteiro de demonstração

1. Abra Minha casa e busque `escritorio` ou `Lia`. Limpe a busca.
2. Toque em Adicionar item, tente salvar vazio e depois preencha nome, local e pessoa.
3. Reabra o item, apague a pessoa e salve para registrar a devolução. Confira o total de empréstimos e reinicie o app para validar persistência.
4. Para testar Conta, defina `CUBBI_API_URL` em `.env` com a origem HTTPS da API de teste, sem caminho. Execute `bun scripts/configure-api.ts` e reinicie o servidor. Solicite o código com uma conta de teste, confirme os seis dígitos, volte à lista, reabra Conta e saia. Sem essa variável o inventário funciona offline e o login fica desativado.

## Decisões de compatibilidade

- A POC usa os projetos nativos do NitroUI 0.6.1. O [plugin Uniwind em alfa](https://registry.npmjs.org/uniwind/1.15.0-alpha.0) declara `^0.6.0` para o renderer e o core. Revalidar esses pares antes de atualizar o NitroUI. O tema está em `src/global.css`. A navegação usa estado React e a interface está em pt-BR.
- TanStack Query gerencia o inventário e a sessão. TanStack Form controla a edição. Os dados de demonstração são locais, compartilhados entre as contas deste dispositivo e independentes do inventário da API. Use apenas dados fictícios. Câmera, push, compras, assistente, sincronização e login social ficam fora da POC.
- O cliente de Better Auth 1.7.12 acessa `Request.prototype`, ausente no [runtime de rede do NitroUI](https://nitro-ui.com/docs/networking). O app chama os [endpoints de OTP](https://better-auth.com/docs/plugins/email-otp) com fetch nativo e mantém o cookie apenas em memória. Os testes usam o servidor Better Auth real com adaptador em memória. Validar cookies no dispositivo e armazenamento protegido antes de persistir sessões.
- O app original usava SecureStore e arquivos JSON. Não foi identificado SQLite. [Nitro MMKV](https://nitro-ui.com/docs/storage) não cifra dados e exige Android de 64 bits. A instância `cubbi-poc` grava apenas o inventário de teste. A rotina `copyLegacyPreferences` copia somente idioma, tema e boas-vindas, preserva origem e destino existente e verifica a leitura. Ela não roda automaticamente. Para uma atualização real, implementar o leitor do SecureStore no mesmo sandbox do app anterior e testar uma atualização com dados de teste e recuperação. Não apagar arquivos, chaves ou caches existentes.

Veja [EAS Build](RELEASING.md) para os limites da distribuição.
