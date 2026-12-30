import { useState } from 'react';

import { MAX_MONTHS, parseMoney, parseNumber, problemWith, sliderRanges, type Deal, type Terms } from '@/lib/deal';
import { moneyError } from '@/lib/forms';
import { fmt, moneyText, type Strings } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { Choices, Field, Txt } from './ui';

/** What is typed in the form, as text. */
export type Draft = Record<'item' | 'seller' | 'cash' | 'deposit' | 'instalment' | 'months' | 'fees', string> & Pick<Terms, 'type'>;
export const emptyDraft: Draft = { type: 'hire', item: '', seller: '', cash: '', deposit: '', instalment: '', months: '', fees: '' };
export const draftOf = (d: Deal): Draft => ({
  type: d.type,
  item: d.item,
  seller: d.seller,
  cash: moneyText(d.cashCents),
  deposit: d.depositCents ? moneyText(d.depositCents) : '',
  instalment: moneyText(d.instalmentCents),
  months: String(d.months),
  fees: d.feesCents ? moneyText(d.feesCents) : '',
});

type Key = 'cash' | 'deposit' | 'instalment' | 'months' | 'fees';
function errorsIn(t: Strings, d: Draft): Record<Key, string | null> {
  const needed = (text: string) => moneyError(t, text) ?? (parseMoney(text) ? null : t.needMoney);
  const months = parseNumber(d.months);
  return {
    cash: needed(d.cash),
    deposit: moneyError(t, d.deposit, true),
    instalment: needed(d.instalment),
    months: months !== null && Number.isInteger(months) && months >= 1 && months <= MAX_MONTHS ? null : fmt(t.badMonths, { b: MAX_MONTHS }),
    fees: moneyError(t, d.fees, true),
  };
}

/** The typed figures, or null while one is missing or wrong. */
export function termsOf(t: Strings, d: Draft, date: string): Terms | null {
  if (Object.values(errorsIn(t, d)).some(Boolean)) return null;
  return {
    type: d.type,
    cashCents: parseMoney(d.cash)!,
    depositCents: parseMoney(d.deposit) ?? 0,
    instalmentCents: parseMoney(d.instalment)!,
    months: parseNumber(d.months)!,
    feesCents: parseMoney(d.fees) ?? 0,
    date,
  };
}
export function problemText(t: Strings, terms: Terms) {
  const problem = problemWith(terms);
  return problem && t[`problem_${problem}`];
}

export function TermsForm({ draft, onChange, showAll }: { draft: Draft; onChange: (d: Draft) => void; showAll?: boolean }) {
  const { t } = useStore();
  // An error shows once its field has been left, or after a try to save.
  const [left, setLeft] = useState<Partial<Record<Key, boolean>>>({});
  const errors = errorsIn(t, draft);
  const set = (key: keyof Draft) => (value: string) => onChange({ ...draft, [key]: value });
  const months = errors.months ? null : parseNumber(draft.months);
  const ranges = sliderRanges({
    type: draft.type,
    cashCents: parseMoney(draft.cash),
    depositCents: parseMoney(draft.deposit) ?? 0,
    months,
  });
  const field = (key: Key, label: string, hint?: string) => (
    <Field
      label={label}
      hint={hint}
      value={draft[key]}
      onChange={set(key)}
      slider={key === 'cash' ? undefined : { range: ranges[key], value: parseNumber(draft[key]) ?? 0 }}
      onBlur={() => setLeft((l) => ({ ...l, [key]: true }))}
      error={showAll || (left[key] && draft[key]) ? errors[key] : null}
    />
  );
  return (
    <>
      <Choices
        label={t.type}
        value={draft.type}
        onChange={(type) => onChange({ ...draft, type })}
        options={[{ value: 'hire', label: t.type_hire }, { value: 'credit', label: t.type_credit }]}
      />
      <Txt kind="small" color="muted">{t[`typeHint_${draft.type}`]}</Txt>
      {field('cash', t.cash, parseMoney(draft.cash) ? t.cashHint : `${t.cashHint} ${t.sliderHint}`)}
      {field('deposit', t.deposit, t.depositHint)}
      {field('months', t.months)}
      {field('instalment', t.instalment)}
      {field('fees', t.fees, t.feesHint)}
    </>
  );
}

/** Optional, so the check screen puts it after the result. */
export function NameFields({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const { t } = useStore();
  return (
    <>
      <Field label={t.item} value={draft.item} onChange={(item) => onChange({ ...draft, item })} numeric={false} />
      <Field label={t.seller} hint={t.sellerHint} value={draft.seller} onChange={(seller) => onChange({ ...draft, seller })} numeric={false} />
    </>
  );
}
