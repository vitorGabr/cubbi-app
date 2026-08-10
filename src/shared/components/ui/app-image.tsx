import { Image } from 'expo-image';
import { withUniwind } from 'uniwind';

// O uniwind só injeta `className` nos componentes do React Native. Componentes de
// terceiros precisam do HOC, senão a prop é ignorada e a imagem fica sem tamanho.
export const AppImage = withUniwind(Image);
