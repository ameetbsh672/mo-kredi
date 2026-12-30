import { router } from 'expo-router';
import { useState } from 'react';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { Btn, Field } from '@/components/ui';
import { drop, newId, parseNumber, put, toKey, validDate } from '@/lib/deal';
import { confirm, numberError } from '@/lib/forms';
import { CAP_RATES } from '@/lib/rules';
import { useStore } from '@/lib/store';

export function CapForm({ id }: { id?: string }) {
  const { state, t, update } = useStore();
  const old = state.rates.find((r) => r.id === id);
  const [cap, setCap] = useState(old ? String(old.cap) : '');
  const [late, setLate] = useState(String(old?.late ?? 2));
  const [date, setDate] = useState(old?.effectiveDate ?? toKey(new Date()));
  const [source, setSource] = useState(old?.source ?? '');
  const [tried, setTried] = useState(false);

  const capError = numberError(t, cap, 0.1, 100);
  const lateError = numberError(t, late, 0, 100);
  const taken = [...CAP_RATES, ...state.rates].some((r) => r.id !== id && r.effectiveDate === date);
  const dateError = !validDate(date) ? t.badDate : taken ? t.rateTaken : null;

  const save = () => {
    setTried(true);
    if (capError || lateError || dateError) return;
    const rate = { id: old?.id ?? newId(), cap: parseNumber(cap)!, late: parseNumber(late)!, effectiveDate: date, source: source.trim() };
    update((s) => ({ ...s, rates: put(s.rates, rate) }));
    router.back();
  };
  const remove = () =>
    confirm(t, t.deleteAsk, t.cannotUndo, t.delete, () => {
      update((s) => ({ ...s, rates: drop(s.rates, id!) }));
      router.back();
    });

  return (
    <Screen
      footer={
        <>
          <Btn kind="main" label={t.save} onPress={save} />
          {old && <Btn kind="danger" label={t.delete} onPress={remove} />}
        </>
      }>
      <Field label={t.capField} value={cap} onChange={setCap} error={tried ? capError : null} />
      <Field label={t.lateField} value={late} onChange={setLate} error={tried ? lateError : null} />
      <DateField label={t.from} value={date} onChange={setDate} error={tried ? dateError : null} />
      <Field label={t.source} value={source} onChange={setSource} numeric={false} />
    </Screen>
  );
}
