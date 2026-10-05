import { router } from 'expo-router';

export type LocationPickerParams = {
  nodeId: string;
  currentId?: string;
  session?: string;
};

export function openLocationPicker({ nodeId, currentId, session }: LocationPickerParams): void {
  router.push({
    pathname: '/locations',
    params: {
      nodeId,
      ...(currentId ? { currentId } : {}),
      ...(session ? { session } : {}),
    },
  });
}

export function openLocationLevel(
  params: LocationPickerParams,
  location: { id: string; title: string },
): void {
  router.push({
    pathname: '/locations/[location-id]',
    params: { ...params, 'location-id': location.id, title: location.title },
  });
}
