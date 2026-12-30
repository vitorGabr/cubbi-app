---
name: onde-ta-icons
description: Criar ou ajustar ícones 3D do Cubbi e integrar recursos compartilhados aos apps nativos; não para alterações comuns de layout ou símbolos flat.
---

# Ícones do Cubbi

Inspecione os recursos existentes antes de criar arte. Prefira volumes arredondados, materiais cerâmicos suaves e silhuetas legíveis em tamanho pequeno. Verde e menta são referências da marca.

Use geração de imagens para arte raster 3D. Peça transparência real, sem fundo quadrado ou chão, com margens adequadas. Preserve alpha ao redimensionar com Pillow. Não substitua arte 3D por SVG.

Consulte a referência pertinente em `references/` (marca, adicionar, objetos ou resumo da casa). Preserve as chaves pt-BR sem acentos e os tamanhos existentes em `assets/icons-3d/`. Para objetos, o nome é salvo em `metadata.icon`, sem upload; preserve o restante dos metadados. Fotos têm prioridade.

A fonte da marca em `assets/brand/app-icon-3d.png` e o glifo `assets/brand/app-glyph.svg` são recursos compartilhados. Preserve as variantes de instalação, splash e marca. Não confunda ícone de instalação com apresentação transparente dentro do app.

Para Swift, consulte `apps/ios-native/scripts/prepare-assets.py` e `apps/ios-native/App/DesignSystem/CubbiAssets.swift`, incluindo os seletores de objeto e ambiente quando aplicável. Execute o script de preparação de assets e confira o catálogo gerado. Não versione o catálogo gerado. Inspecione a arte pequena, margens, opacidade e alpha, e valide o app no CI nativo. Preserve prompts reutilizáveis.
