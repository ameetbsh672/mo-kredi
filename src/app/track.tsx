import { useLocalSearchParams } from 'expo-router';

import { TrackScreen } from '@/screens/track';

export default function TrackRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <TrackScreen id={id} />;
}
