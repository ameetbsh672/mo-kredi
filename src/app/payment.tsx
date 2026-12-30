import { useLocalSearchParams } from 'expo-router';

import { PaymentScreen } from '@/screens/payment';

export default function PaymentRoute() {
  const { id, n } = useLocalSearchParams<{ id?: string; n?: string }>();
  return <PaymentScreen id={id} n={Number(n)} />;
}
