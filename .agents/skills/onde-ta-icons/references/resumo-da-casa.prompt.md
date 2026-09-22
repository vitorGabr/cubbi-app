# Ícone de resumo da casa

Gerado a partir do prompt principal abaixo (prancheta com gráfico). A arte foi recortada, os pixels com alpha < 48 foram zerados (halo do recorte) e o objeto foi recentralizado com ~10% de margem antes de `bun run icons:optimize`. Variantes em `assets/icons-3d/{96,256,384,768}/resumo-da-casa.webp`.

Ícone de ação da tela "Resumo da casa" (`/insights`), usado no estado vazio, no card da home e na entrada do "Mais". Não entra em `ITEM_ICONS` nem em `ENVIRONMENT_ICONS`. Chave: `resumo-da-casa`. Deve combinar com `sofa`, `etiqueta` e `caixa-com-lupa`.

## Prompt

Use case: stylized-concept. Asset: 3D icon for the "home summary" screen of a household inventory app, matching an existing set of soft matte clay icons (a teal sofa with cream cushions, a green price tag, a cardboard box with a magnifier). Subject: one chunky rounded clipboard. Cream-white paper sheet with softly rounded corners, a thick emerald-teal clipboard board behind it peeking out on the sides, and a rounded teal clip at the top center. On the paper: one large donut chart on the upper half, split into three soft segments in teal, mint green and warm sand, and below it two short horizontal rounded bars in mint and teal suggesting a list. No numbers, no text, no letters. Soft matte ceramic/clay material, gentle studio lighting, subtle mint highlight at upper left and deeper teal shading at lower right, very restrained specular highlights, same softness as a clay toy. Slightly elevated front three-quarter view, very slight tilt to the right, balanced and readable silhouette at 40 pixels. Isolated on a genuinely transparent background, no square tile, no backdrop, no ground plane, no drop shadow, no extra objects. Square 1024x1024 canvas, object centered occupying about 80 percent of the height with even transparent margins, all parts fully visible.

## Variação (casa com gráfico)

Use case: stylized-concept. Same soft matte clay icon style as above. Subject: a small rounded teal house with a soft mint roof, and a cream round badge attached to its front showing a three-segment donut chart in teal, mint and warm sand. No door details, no windows text, no letters. Slightly elevated front three-quarter view, isolated on genuinely transparent background, no ground plane, no drop shadow, square canvas with the object centered at about 80 percent height.

## Integração

1. Salvar a arte como `resumo-da-casa.png` (com alpha).
2. `bun run icons:optimize <caminho>/resumo-da-casa.png`.
3. Registrar a chave em `icon-3d.catalog.ts` e os `require` em `icon-3d.registry.ts`.
4. Trocar `etiqueta` por `resumo-da-casa` em `src/app/(app)/insights.tsx` e `insights-summary-card.tsx`, e usar `icon3d="resumo-da-casa"` na linha do "Mais".
