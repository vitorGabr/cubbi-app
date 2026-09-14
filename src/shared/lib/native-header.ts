import { Platform } from 'react-native';

/**
 * No iOS as telas usam o header do `UINavigationController` (título, voltar e ações nativas). As
 * outras plataformas continuam desenhando o header dentro da própria tela.
 */
export const hasNativeHeader = Platform.OS === 'ios';

/** iOS 26+ desenha as barras com Liquid Glass; antes disso o header transparente precisa de blur. */
export const supportsLiquidGlass =
  Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 26;
