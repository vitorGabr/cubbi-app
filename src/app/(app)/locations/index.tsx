import { useLocalSearchParams } from 'expo-router';

import { LocationPickerLevel } from '@/features/nodes/components/location-picker-level';
import type { LocationPickerParams } from '@/features/nodes/services/open-location-picker';

export default function LocationPickerScreen() {
  const params = useLocalSearchParams<LocationPickerParams>();

  return <LocationPickerLevel params={params} />;
}
