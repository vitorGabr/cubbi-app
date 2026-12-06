export const PHOTO_STARTS = ['camera', 'gallery'] as const;

export type PhotoStart = (typeof PHOTO_STARTS)[number];

export function photoStartOf(value: unknown): PhotoStart | undefined {
  return PHOTO_STARTS.find((start) => start === value);
}
