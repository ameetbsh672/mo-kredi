import { router } from 'expo-router';
import { useState } from 'react';

import { DateField } from '@/components/date-field';
import { ReminderChoice } from '@/components/reminder-choice';
import { Screen } from '@/components/screen';
import { Btn, Txt } from '@/components/ui';
import { addMonths, toKey, validDate } from '@/lib/deal';
import { useStore } from '@/lib/store';

export function TrackScreen({ id }: { id?: string }) {
  const { t, update } = useStore();
  const [firstDue, setFirstDue] = useState(() => addMonths(toKey(new Date()), 1));
  const ok = validDate(firstDue);
  const start = () => {
    if (!ok) return;
    update((s) => ({ ...s, deals: s.deals.map((d) => (d.id === id ? { ...d, firstDue, status: 'active' as const } : d)) }));
    router.back();
  };
  return (
    <Screen footer={<Btn kind="main" label={t.startTracking} onPress={start} />}>
      <Txt color="muted">{t.trackText}</Txt>
      <DateField label={t.firstDue} value={firstDue} onChange={setFirstDue} error={ok ? null : t.badDate} />
      <ReminderChoice />
    </Screen>
  );
}
