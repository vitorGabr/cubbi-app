export const STARTER_ENVIRONMENTS = [
  { id: 'kitchen', icon: 'panela', nameKey: 'nodes:home.starters.kitchen' },
  { id: 'bedroom', icon: 'cama', nameKey: 'nodes:home.starters.bedroom' },
  { id: 'living', icon: 'sofa', nameKey: 'nodes:home.starters.living' },
  { id: 'bathroom', icon: 'banheiro', nameKey: 'nodes:home.starters.bathroom' },
  { id: 'garage', icon: 'caixa-de-ferramentas', nameKey: 'nodes:home.starters.garage' },
  { id: 'office', icon: 'livro', nameKey: 'nodes:home.starters.office' },
] as const;

export type StarterEnvironment = (typeof STARTER_ENVIRONMENTS)[number];
