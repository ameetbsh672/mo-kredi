import { useState } from 'react';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { draftOf, NameFields, problemText, TermsForm, termsOf } from '@/components/terms-form';
import { Btn, Card, Txt } from '@/components/ui';
import { put, trimPayments, validDate, type Deal } from '@/lib/deal';
import { confirm, useLeaveGuard } from '@/lib/forms';
import { fmt } from '@/lib/i18n';
import { useStore } from '@/lib/store';

export function DealForm({ id }: { id?: string }) {
  const { state } = useStore();
  const deal = state.deals.find((d) => d.id === id);
  return deal ? <Form deal={deal} /> : null;
}

function Form({ deal }: { deal: Deal }) {
  const { t, update } = useStore();
  const [start] = useState(() => draftOf(deal));
  const [draft, setDraft] = useState(start);
  const [date, setDate] = useState(deal.date);
  const [firstDue, setFirstDue] = useState(deal.firstDue);
  const [tried, setTried] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(start) || date !== deal.date || firstDue !== deal.firstDue;
  const leave = useLeaveGuard(t, changed);

  const terms = termsOf(t, draft, date);
  const problem = terms && problemText(t, terms);
  const datesOk = validDate(date) && (firstDue === null || validDate(firstDue));

  const save = () => {
    setTried(true);
    if (!terms || problem || !datesOk) return;
    const next = { ...deal, ...terms, item: draft.item.trim(), seller: draft.seller.trim(), firstDue };
    const go = () => {
      update((s) => ({ ...s, deals: put(s.deals, trimPayments(next)) }));
      leave();
    };
    if (trimPayments(next).payments.length < next.payments.length) {
      confirm(t, fmt(t.shorterAsk, { n: next.months }), t.cannotUndo, t.save, go);
    } else go();
  };

  return (
    <Screen
      footer={
        <>
          {!!problem && <Txt color="warn" accessibilityLiveRegion="polite">{problem}</Txt>}
          <Btn kind="main" label={t.save} onPress={save} />
        </>
      }>
      <TermsForm draft={draft} onChange={setDraft} showAll={tried} />
      <NameFields draft={draft} onChange={setDraft} />
      <Card>
        <DateField label={t.dealDate} value={date} onChange={setDate} error={validDate(date) ? null : t.badDate} />
        {firstDue !== null && (
          <DateField label={t.firstDue} value={firstDue} onChange={setFirstDue} error={validDate(firstDue) ? null : t.badDate} />
        )}
      </Card>
    </Screen>
  );
}
