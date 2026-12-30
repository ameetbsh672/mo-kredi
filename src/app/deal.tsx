import { useLocalSearchParams } from 'expo-router';

import { DealScreen } from '@/screens/deal';

export default function DealRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <DealScreen id={id} />;
}
