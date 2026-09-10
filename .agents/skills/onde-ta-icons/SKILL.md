---
name: onde-ta-icons
description: Criar ou ajustar ícones 3D do Onde Tá e integrar seus assets no app. Use para novos ícones de objetos, ações ou marca; não para alterações comuns de layout ou ícones flat Lucide.
---

# Ícones do Onde Tá

Esta skill é específica deste repositório. Caminhos de código e comandos abaixo são relativos à raiz do app; os links de referência são relativos a esta skill.

## Direção visual e geração

Inspecione os assets que a nova arte deve acompanhar. Prefira volumes arredondados, materiais cerâmicos suaves e silhuetas legíveis em tamanho pequeno. Verde e menta são referências da marca, não uma restrição para todos os objetos do catálogo.

Use a ferramenta integrada de geração de imagens para criar ou editar a arte raster. Peça transparência real para ícones isolados, sem fundo quadrado ou chão, e margens suficientes para não cortar o objeto. Preserve a transparência ao converter e redimensionar com Sharp. Não substitua um pedido de arte 3D por um desenho SVG.

Leia apenas a referência relevante e adapte o prompt ao pedido:

- [Marca: caixa com marcador](references/app-icon-3d.prompt.md): ícone principal e identidade visual.
- [Adicionar: esfera verde com plus branco](references/add-icon-3d.prompt.md): botão central da barra, sem rótulo visível; preserve o nome acessível.

Salve novos prompts nesta pasta de referências e a arte final nas pastas de assets abaixo. Não deixe arquivos consumidos pelo app apenas no diretório de saída da ferramenta.

## Ícones de objetos e ações

- A arte original (PNG ou WebP com alpha) não é versionada. Nomeie o arquivo em pt-br sem acentos, pois o nome vira a chave do ícone.
- Execute `bun run icons:optimize <caminho-da-arte>`: gera `assets/icons-3d/256/<nome>.webp` e `assets/icons-3d/768/<nome>.webp`. O script não gera desenhos nem registra ícones. Para reprocessar um ícone existente sem a arte original, use a variante de 768 px como entrada.
- Registre a chave em `src/shared/components/ui/icon-3d/icon-3d.catalog.ts` e os dois `require` estáticos em `icon-3d.registry.ts`, na mesma pasta. Use `Icon3D` na interface.
- Só inclua no seletor de ambientes quando fizer sentido para um ambiente: `ENVIRONMENT_ICONS` no catálogo. Cada entrada também exige um tint existente.
- Só inclua no seletor de itens quando representar um objeto guardado: `ITEM_ICONS` em `src/features/nodes/services/item-icon.ts`. Ícones de ação não entram nesse seletor.
- Itens salvam a chave em `metadata.icon`, sem upload da imagem. Ao editar, preserve as outras chaves de metadata; fotos têm prioridade na exibição.

## Marca e ícone de instalação

A fonte transparente é `assets/brand/app-icon-3d.png`. Leia `scripts/generate-brand-assets.ts` antes de alterar a geração e execute `bun run brand:generate` depois de substituir a fonte.

O script gera o ícone opaco de instalação, o tile usado na UI, foreground do Android, splash e favicon. O SVG `assets/brand/app-glyph.svg` continua como fonte plana das notificações e da variante monocromática: volumes 3D não substituem esse glifo.

Home e login usam a variante transparente de `AppIconTile` em `src/shared/components/ui/brand-mark.tsx`, atualmente ligada a `assets/images/splash-icon.png`. Não confunda essa apresentação com o ícone de instalação, que precisa de fundo opaco e margem para a máscara do sistema.

## Conferência

Inspecione a arte gerada e a variante pequena, conferindo legibilidade e alpha. Para a marca, confira também dimensões, opacidade e margens dos assets finais. Se mudar código ou configuração Expo, consulte a documentação exata do SDK indicada no AGENTS.md.

Execute as verificações exigidas pelo repositório (`bun run verify`) e relate bloqueios sem alterar testes alheios para fazê-los passar. Entregue os caminhos dos assets e da referência de prompt, indique o método de geração e explique onde a arte foi aplicada.
