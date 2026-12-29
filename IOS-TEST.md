# Teste iOS do Cubbi

## Triagem local no Windows

O Peach (PeachSim) está instalado no Ubuntu do WSL2 em `~/.local/bin/peach`. A CLI consultada foi a v0.1.4331 (beta privada), com runtime v0.1.3680.

No PowerShell, entre no Ubuntu com `wsl.exe -d Ubuntu`. Use Bun para Linux em uma cópia limpa do projeto no sistema de arquivos do Ubuntu. Evite compartilhar `node_modules` e `.nitro` entre sistemas. Na pasta que contém o `package.json` do NitroUI, execute:

```sh
bun install --frozen-lockfile
bun run nitro-ui prepare
~/.local/bin/peach --version
export CONFIGURATION=Debug
export TARGET_BUILD_DIR="$PWD/ios/.build/peach-xcode/Build/Products/Debug-iphonesimulator"
export UNLOCALIZED_RESOURCES_FOLDER_PATH=NitroUI.app
export DERIVED_FILE_DIR="$PWD/ios/.build/peach-xcode/Build/Intermediates.noindex/NitroUI.build/Debug-iphonesimulator/NitroUI.build/DerivedSources"
mkdir -p "$DERIVED_FILE_DIR" "$TARGET_BUILD_DIR/NitroUI.app"
bun run nitro-ui bundle --xcode
~/.local/bin/peach compat --app ./ios/NitroUI.xcodeproj --verbose
```

No Windows, o Peach interrompeu o diagnóstico por falta de `.nitro/NitroUI.xcconfig`. O `prepare` do NitroUI 0.6.1 pula a geração dos arquivos iOS no Windows, conforme `node_modules/nitro-ui-cli/src/prepare.ts`. Por isso, os passos acima usam Linux desde a instalação. O Peach pode atualizar seu motor e baixar o SDK automaticamente. A opção `--report` envia resultados ao fornecedor e foi omitida.

No Ubuntu, a instalação gerou o xcconfig. A primeira análise pediu o arquivo NitroUIFramework.c. Depois da fase de bundle acima, o diagnóstico retornou `Mixed-language Xcode targets without a bridging header remain unknown`. O teste não confirmou execução de Swift e C pelo Peach. O caminho de DerivedSources corresponde à versão testada e pode mudar.

O [Peach para iOS](https://peachsim.com/docs/peach/ios) compila Swift para WebAssembly e limita as fases de script do Xcode às que geram Swift ou `Info.plist`. O projeto `ios/NitroUI.xcodeproj/project.pbxproj` usa `bundle --xcode` para gerar `NitroUIFramework.c` e recursos. A [matriz de suporte](https://peachsim.com/docs/peach/platforms) não confirma esse fluxo do NitroUI independente. Mesmo um diagnóstico sem erros não comprova que o app executa. Para experimentar após a triagem, use `~/.local/bin/peach open ./ios/NitroUI.xcodeproj` no Ubuntu.

## Validação no simulador da Apple

Conforme a [instalação do NitroUI](https://nitro-ui.com/docs/installation), use um Mac Apple Silicon com Bun, Xcode 27 e um runtime de simulador iOS instalado. Em uma cópia limpa, com um simulador de teste sem dados pessoais, execute:

```sh
bun install --frozen-lockfile
bun run nitro-ui prepare
open -a Simulator
xcrun simctl list devices booted
bun run ios --device <UDID>
```

Substitua `<UDID>` pelo identificador listado. Também é possível abrir `ios/NitroUI.xcodeproj` no Xcode, selecionar o simulador e usar Run. Não use um dispositivo com dados reais para validar a migração.

1. Confirme que aparece a interface do Cubbi, sem erros de inicialização ou de carregamento do bundle.
2. Use o fluxo de demonstração. Confira a área segura, a rolagem e a visibilidade dos campos com o teclado aberto.
3. Envie o formulário com dados inválidos e verifique que a lista permanece intacta. Corrija os dados e confirme que o registro aparece uma única vez.
4. Navegue para outra tela e volte. Encerre o processo e reabra o app para distinguir o estado em memória dos dados persistidos.
5. Registre versão do iOS, modelo, revisão do projeto, resultado e primeira mensagem de erro, sem credenciais nem dados pessoais.
