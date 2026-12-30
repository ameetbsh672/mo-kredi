import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { RatesFooter } from '@/components/result';
import { Screen } from '@/components/screen';
import { Chip, Txt } from '@/components/ui';
import { check, flagged } from '@/lib/deal';
import { fmt, formatMoney, formatRate } from '@/lib/i18n';
import { dealName } from '@/lib/report';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';

const MAX = 3;

export function CompareScreen() {
  const { state, t } = useStore();
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const [chosen, setChosen] = useState(() => state.deals.filter((d) => d.status === 'quote').slice(-MAX).map((d) => d.id));
  const deals = state.deals.filter((d) => chosen.includes(d.id));

  const columns = deals.flatMap((d) => {
    const r = check(d, state.rates);
    if (!r) return [];
    return [
      { key: d.id, title: dealName(t, d), rate: formatRate(t, r.rateWithFees ?? r.rate), bad: flagged(r), monthly: fmt(t.perMonth, { x: formatMoney(d.instalmentCents), n: d.months }), total: r.totalCents, cost: r.costCents },
    ];
  });
  if (deals.length) {
    const cash = Math.min(...deals.map((d) => d.cashCents));
    columns.unshift({ key: 'cash', title: t.payCash, rate: formatRate(t, 0), bad: false, monthly: '\u2013', total: cash, cost: 0 });
  }
  // Cash wins nearly always, so the mark goes to the cheapest of the deals.
  const lowest = Math.min(...columns.slice(1).map((c) => c.total));

  const cell = (label: string, value: string, bad = false) => (
    <View accessible>
      <Txt kind="small" color="muted">{label}</Txt>
      <Txt color={bad ? 'warn' : 'ink'} style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{value}</Txt>
    </View>
  );

  return (
    <Screen>
      <Txt color="muted">{fmt(t.compareHint, { n: MAX })}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {state.deals.map((d) => {
          const on = chosen.includes(d.id);
          return (
            <Chip
              key={d.id}
              on={on}
              label={dealName(t, d)}
              disabled={!on && chosen.length >= MAX}
              onPress={() => setChosen(on ? chosen.filter((x) => x !== d.id) : [...chosen, d.id])}
            />
          );
        })}
      </View>
      <ScrollView horizontal style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
        {columns.map((c) => {
          const best = columns.length > 2 && c.key !== 'cash' && c.total === lowest;
          return (
            <View
              key={c.key}
              style={{ width: 156 * Math.max(1, fontScale), padding: 14, gap: 12, borderRadius: 16, borderWidth: 2, borderColor: best ? theme.ok : theme.card, backgroundColor: theme.card }}>
              <Txt numberOfLines={2} accessibilityRole="header" style={{ fontWeight: '700', minHeight: 40 * fontScale }}>{c.title}</Txt>
              {cell(t.totalPaid, formatMoney(c.total))}
              {cell(t.cost, formatMoney(c.cost))}
              {cell(t.yearlyRate, c.rate, c.bad)}
              {cell(t.payments, c.monthly)}
              {best && <Txt kind="small" color="ok" style={{ fontWeight: '700' }}>{t.lowest}</Txt>}
            </View>
          );
        })}
      </ScrollView>
      {columns.length > 0 && <RatesFooter />}
    </Screen>
  );
}
