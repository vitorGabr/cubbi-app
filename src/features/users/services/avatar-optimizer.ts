import { ImageManipulator, type ImageRef, SaveFormat } from 'expo-image-manipulator';

/** O avatar é exibido no máximo em ~96pt, então 512px cobre telas 3x com folga. */
const maxAvatarDimension = 512;
const jpegCompression = 0.8;

/**
 * Reduz e recomprime a foto antes do upload. Nesse tamanho o JPEG resultante
 * fica bem abaixo do limite de 2 MB aceito pela API.
 */
export async function optimizeAvatarImage(uri: string): Promise<string> {
  const source = await ImageManipulator.manipulate(uri).renderAsync();
  const largestSide = Math.max(source.width, source.height);

  const rendered =
    largestSide > maxAvatarDimension ? await resizeToMaxDimension(source, largestSide) : source;

  const result = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: jpegCompression,
  });

  return result.uri;
}

async function resizeToMaxDimension(source: ImageRef, largestSide: number): Promise<ImageRef> {
  const scale = maxAvatarDimension / largestSide;
  const context = ImageManipulator.manipulate(source);

  context.resize({
    width: Math.round(source.width * scale),
    height: Math.round(source.height * scale),
  });

  return context.renderAsync();
}
