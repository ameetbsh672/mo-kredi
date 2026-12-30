import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { Btn, Field, Txt } from '@/components/ui';
import { parseMoney, schedule, toKey, validDate, type Payment } from '@/lib/deal';
import { moneyError } from '@/lib/forms';
import { fmt, formatDate, moneyText } from '@/lib/i18n';
import { useStore } from '@/lib/store';

export function PaymentScreen({ id, n }: { id?: string; n: number }) {
  const { state, t, update } = useStore();
  const deal = state.deals.find((d) => d.id === id);
  const line = deal && schedule(deal).find((x) => x.n === n);
  const old = line?.payment;
  const [amount, setAmount] = useState(() => moneyText(old?.cents ?? deal?.instalmentCents ?? 0));
  const [date, setDate] = useState(old?.paidDate ?? toKey(new Date()));
  const [tried, setTried] = useState(false);
  if (!deal || !line) return null;

  const amountError = moneyError(t, amount) ?? (parseMoney(amount) ? null : t.needMoney);
  const store = (payment: Payment | null) => {
    update((s) => ({
      ...s,
      deals: s.deals.map((d) => (d.id === id ? { ...d, payments: [...d.payments.filter((p) => p.n !== n), ...(payment ? [payment] : [])] } : d)),
    }));
    router.back();
  };
  const save = () => {
    setTried(true);
    if (!amountError && validDate(date)) store({ n, paidDate: date, cents: parseMoney(amount)! });
  };

  return (
    <>
      <Stack.Screen options={{ title: fmt(t.instalmentN, { n }) }} />
      <Screen
        footer={
          <>
            <Btn kind="main" label={old ? t.save : fmt(t.markPaid, { n })} onPress={save} />
            {old && <Btn kind="danger" label={t.undoPaid} onPress={() => store(null)} />}
          </>
        }>
        {line.due && <Txt color="muted">{fmt(t.noteTitle, { d: formatDate(state.lang, line.due) })}</Txt>}
        <Field label={t.amountPaid} value={amount} onChange={setAmount} error={tried ? amountError : null} />
        <DateField label={t.datePaid} value={date} onChange={setDate} error={validDate(date) ? null : t.badDate} />
      </Screen>
    </>
  );
}
