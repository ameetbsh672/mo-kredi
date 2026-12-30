import { router } from 'expo-router';
import { useState } from 'react';

import { RatesFooter, ResultCard } from '@/components/result';
import { Screen } from '@/components/screen';
import { emptyDraft, NameFields, problemText, TermsForm, termsOf } from '@/components/terms-form';
import { Btn, Card, Txt } from '@/components/ui';
import { check, newId } from '@/lib/deal';
import { useStore, useToday } from '@/lib/store';

export function CheckScreen() {
  const { state, t, update } = useStore();
  const today = useToday();
  const [draft, setDraft] = useState(emptyDraft);
  const [round, setRound] = useState(0); // a new form after clearing
  const terms = termsOf(t, draft, today);
  const problem = terms && problemText(t, terms);
  const result = terms && check(terms, state.rates);

  const clear = () => {
    setDraft(emptyDraft);
    setRound((n) => n + 1);
  };
  const save = () => {
    if (!terms) return;
    const id = newId();
    update((s) => ({
      ...s,
      deals: [
        ...s.deals,
        { ...terms, id, item: draft.item.trim(), seller: draft.seller.trim(), status: 'quote', firstDue: null, payments: [] },
      ],
    }));
    clear();
    router.push({ pathname: '/deal', params: { id } });
  };

  return (
    <Screen title={t.checkTitle}>
      <Txt color="muted">{t.checkIntro}</Txt>
      <TermsForm key={round} draft={draft} onChange={setDraft} />
      {result ? (
        <>
          <ResultCard result={result} />
          <NameFields draft={draft} onChange={setDraft} />
          <Btn kind="main" icon="save" label={t.saveDeal} onPress={save} />
        </>
      ) : (
        <Card tone={problem ? 'warnSoft' : 'accentSoft'}>
          <Txt accessibilityLiveRegion="polite">{problem ?? t.resultEmpty}</Txt>
        </Card>
      )}
      {draft !== emptyDraft && <Btn label={t.clear} onPress={clear} />}
      {result && <RatesFooter />}
    </Screen>
  );
}
