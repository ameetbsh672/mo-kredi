import { useLocalSearchParams } from 'expo-router';

import { CapForm } from '@/screens/cap-form';

export default function CapFormRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <CapForm id={id} />;
}
