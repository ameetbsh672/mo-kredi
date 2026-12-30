import { router } from 'expo-router';

import { RatesFooter } from '@/components/result';
import { Screen } from '@/components/screen';
import { Btn, Card, ListItem, Txt } from '@/components/ui';
import { check, flagged, progress, type Deal } from '@/lib/deal';
import { fmt, formatDate, formatMoney, formatRate } from '@/lib/i18n';
import { dealName } from '@/lib/report';
import { useStore, useToday } from '@/lib/store';

export function DealsScreen() {
  const { state, t } = useStore();
  const today = useToday();
  const newest = [...state.deals].reverse();
  const groups = [
    { title: t.tracked, deals: newest.filter((d) => d.status === 'active') },
    { title: t.quotes, deals: newest.filter((d) => d.status === 'quote') },
    { title: t.finished, deals: newest.filter((d) => d.status === 'ended') },
  ];

  const item = (d: Deal) => {
    const result = check(d, state.rates);
    if (!result) return null;
    const p = d.status === 'active' ? progress(d, state.rates, today) : null;
    const bad = p ? p.overdue.length > 0 : flagged(result);
    const detail = !p
      ? fmt(t.perMonth, { x: formatMoney(d.instalmentCents), n: d.months })
      : p.overdue.length
        ? fmt(t.overdueCount, { n: p.overdue.length })
        : p.next?.due
          ? fmt(t.nextDue, { d: formatDate(state.lang, p.next.due) })
          : t.allPaid;
    return (
      <ListItem
        key={d.id}
        icon={bad ? 'flag' : 'check_circle'}
        color={bad ? 'warn' : 'ok'}
        title={dealName(t, d)}
        detail={[d.seller, detail].filter(Boolean).join(' · ')}
        value={formatRate(t, result.rate)}
        onPress={() => router.push({ pathname: '/deal', params: { id: d.id } })}
      />
    );
  };

  return (
    <Screen title={t.tabDeals}>
      {state.deals.length === 0 ? (
        <>
          <Card>
            <Txt kind="heading">{t.noDeals}</Txt>
            <Txt color="muted">{t.noDealsText}</Txt>
          </Card>
          <Btn kind="main" label={t.checkTitle} onPress={() => router.navigate('/')} />
        </>
      ) : (
        <Btn icon="compare_arrows" label={t.compare} onPress={() => router.push('/compare')} />
      )}
      {groups.filter((g) => g.deals.length > 0).map((g) => (
        <Card key={g.title}>
          <Txt kind="heading" accessibilityRole="header">{g.title}</Txt>
          {g.deals.map(item)}
        </Card>
      ))}
      {state.deals.length > 0 && <RatesFooter />}
    </Screen>
  );
}
