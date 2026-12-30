import { useLocalSearchParams } from 'expo-router';

import { DealForm } from '@/screens/deal-form';

export default function DealFormRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <DealForm id={id} />;
}
