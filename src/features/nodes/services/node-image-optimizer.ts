import { ImageManipulator, type ImageRef, SaveFormat } from 'expo-image-manipulator';

const defaultMaxDimension = 1600;
const jpegCompression = 0.7;

export async function optimizeNodeImage(
  uri: string,
  maxDimension = defaultMaxDimension,
): Promise<string> {
  const source = await ImageManipulator.manipulate(uri).renderAsync();
  const largestSide = Math.max(source.width, source.height);

  const rendered =
    largestSide > maxDimension
      ? await resizeToMaxDimension(source, largestSide, maxDimension)
      : source;

  const result = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: jpegCompression,
  });

  return result.uri;
}

async function resizeToMaxDimension(
  source: ImageRef,
  largestSide: number,
  maxDimension: number,
): Promise<ImageRef> {
  const scale = maxDimension / largestSide;
  const context = ImageManipulator.manipulate(source);

  context.resize({
    width: Math.round(source.width * scale),
    height: Math.round(source.height * scale),
  });

  return context.renderAsync();
}
