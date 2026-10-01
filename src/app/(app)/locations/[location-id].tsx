import { useLocalSearchParams } from 'expo-router';

import { LocationPickerLevel } from '@/features/nodes/components/location-picker-level';
import type { LocationPickerParams } from '@/features/nodes/services/open-location-picker';

type LocationLevelParams = LocationPickerParams & { 'location-id': string; title: string };

export default function LocationLevelScreen() {
  const { 'location-id': id, title, ...params } = useLocalSearchParams<LocationLevelParams>();

  return <LocationPickerLevel location={{ id, title }} params={params} />;
}
