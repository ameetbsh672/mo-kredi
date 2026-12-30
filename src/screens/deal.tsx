import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { RatesFooter, ResultCard } from '@/components/result';
import { Screen } from '@/components/screen';
import { Btn, Card, Icon, Meter, Row, Toggle, Txt } from '@/components/ui';
import { check, drop, progress, put, schedule, type Deal, type Row as Line } from '@/lib/deal';
import { shareDeal } from '@/lib/files';
import { confirm } from '@/lib/forms';
import { fmt, formatDate, formatMoney } from '@/lib/i18n';
import { dealName, termRows } from '@/lib/report';
import { useStore, useToday } from '@/lib/store';
import { useTheme } from '@/theme';

export function DealScreen({ id }: { id?: string }) {
  const { state, t, update } = useStore();
  const [withSeller, setWithSeller] = useState(false);
  const [busy, setBusy] = useState(false);
  const deal = state.deals.find((d) => d.id === id);
  const result = deal && check(deal, state.rates);
  if (!deal || !result) return null;

  const change = (over: Partial<Deal>) => update((s) => ({ ...s, deals: put(s.deals, { ...deal, ...over }) }));
  const share = async () => {
    setBusy(true);
    try {
      await shareDeal(t, state, deal, withSeller);
    } catch {
      Alert.alert(t.failed);
    }
    setBusy(false);
  };
  const remove = () =>
    confirm(t, t.deleteAsk, t.cannotUndo, t.delete, () => {
      router.back();
      update((s) => ({ ...s, deals: drop(s.deals, deal.id) }));
    });

  return (
    <>
      <Stack.Screen options={{ title: dealName(t, deal) }} />
      <Screen>
        {deal.status !== 'quote' && <Tracker deal={deal} change={change} />}
        <ResultCard result={result} />
        {deal.status === 'quote' && (
          <Btn kind="main" icon="event_available" label={t.track} onPress={() => router.push({ pathname: '/track', params: { id: deal.id } })} />
        )}
        <Card>
          <Txt kind="heading" accessibilityRole="header">{t.details}</Txt>
          {!!deal.seller && <Txt color="muted">{deal.seller}</Txt>}
          <View style={{ gap: 8 }}>
            {termRows(t, state.lang, deal).map(([label, value]) => <Row key={label} label={label} value={value} />)}
          </View>
          <Btn icon="edit" label={t.edit} onPress={() => router.push({ pathname: '/deal-form', params: { id: deal.id } })} />
        </Card>
        <Card>
          <Btn icon="picture_as_pdf" label={t.share} disabled={busy} onPress={share} />
          {!!deal.seller && <Toggle label={t.includeSeller} hint={t.includeSellerHint} value={withSeller} onChange={setWithSeller} />}
        </Card>
        <Schedule key={deal.status} deal={deal} />
        {deal.status === 'active' && <Btn label={t.endDeal} onPress={() => change({ status: 'ended' })} />}
        {deal.status === 'ended' && <Btn label={t.resume} onPress={() => change({ status: 'active' })} />}
        <Btn kind="danger" label={t.delete} onPress={remove} />
        <RatesFooter />
      </Screen>
    </>
  );
}

function Tracker({ deal, change }: { deal: Deal; change: (over: Partial<Deal>) => void }) {
  const { state, t } = useStore();
  const today = useToday();
  const p = progress(deal, state.rates, today);
  const { next } = p;
  const active = deal.status === 'active';
  return (
    <Card>
      <Txt kind="heading" accessibilityRole="header">{t.payments}</Txt>
      <View accessible>
        <Txt color="muted">{t.paidSoFar}</Txt>
        <Txt kind="title" style={{ fontVariant: ['tabular-nums'] }}>{formatMoney(p.paidCents)}</Txt>
        <Txt color="muted">{fmt(t.ofPrice, { x: formatMoney(p.priceCents) })}</Txt>
      </View>
      <Meter value={p.paidCents / p.priceCents} mark={0.5} color="accent" />
      {deal.type === 'hire' && !p.done && (
        <Txt kind="small">{p.halfPaid ? t.halfNote_done : fmt(t.halfNote_plan, { n: p.halfAt })}</Txt>
      )}
      {active && p.overdue.length > 0 && (
        <Txt color="warn" style={{ fontWeight: '600' }}>
          {fmt(t.overdueText, { n: p.overdue.length, x: formatMoney(p.lateCents) })}
        </Txt>
      )}
      {active && next?.due && (
        <>
          <Row label={fmt(t.nextDue, { d: formatDate(state.lang, next.due) })} value={formatMoney(deal.instalmentCents)} strong />
          <Btn
            kind="main"
            icon="check"
            label={fmt(t.markPaid, { n: next.n })}
            onPress={() => change({ payments: [...deal.payments, { n: next.n, paidDate: today, cents: deal.instalmentCents }] })}
          />
        </>
      )}
      {p.done && <Txt color="ok" style={{ fontWeight: '600' }}>{t.allPaid}</Txt>}
      {active && !p.done && p.settleCents !== null && (
        <View style={{ gap: 4 }}>
          <Row label={t.settle} value={formatMoney(p.settleCents)} />
          <Txt kind="small" color="muted">{fmt(t.settleHint, { s: deal.type === 'hire' ? '5(5)' : '5A' })}</Txt>
        </View>
      )}
    </Card>
  );
}

function Schedule({ deal }: { deal: Deal }) {
  const { state, t } = useStore();
  const today = useToday();
  const [open, setOpen] = useState(deal.status === 'active');
  const { halfAt } = progress(deal, state.rates, today);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
        <Txt kind="heading" style={{ flex: 1 }}>{t.schedule}</Txt>
        <Icon name={open ? 'expand_less' : 'expand_more'} color="accent" />
      </Pressable>
      {open && (
        <View>
          <Txt kind="small" color="muted">{t.scheduleHint}</Txt>
          {schedule(deal).map((line) => (
            <ScheduleLine key={line.n} deal={deal} line={line} today={today} half={deal.type === 'hire' && line.n === halfAt} />
          ))}
        </View>
      )}
    </Card>
  );
}

function ScheduleLine({ deal, line, today, half }: { deal: Deal; line: Line; today: string; half: boolean }) {
  const { state, t } = useStore();
  const theme = useTheme();
  const { payment, due } = line;
  const late = deal.status === 'active' && !payment && due !== null && due < today;
  const status = payment ? fmt(t.paidOn, { d: formatDate(state.lang, payment.paidDate) }) : late ? t.overdue : null;
  return (
    <>
      <Pressable
        accessibilityRole={deal.status === 'active' ? 'button' : undefined}
        disabled={deal.status !== 'active'}
        onPress={() => router.push({ pathname: '/payment', params: { id: deal.id, n: line.n } })}
        android_ripple={{ color: theme.line }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.line }}>
        {deal.status !== 'quote' && (
          <Icon name={payment ? 'check_circle' : late ? 'flag' : 'radio_button_unchecked'} color={payment ? 'ok' : late ? 'warn' : 'muted'} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}>
            <Txt style={{ fontWeight: '600' }}>{due ? `${line.n}. ${formatDate(state.lang, due)}` : fmt(t.instalmentN, { n: line.n })}</Txt>
            <Txt style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{formatMoney(payment?.cents ?? deal.instalmentCents)}</Txt>
          </View>
          {status && <Txt kind="small" color={late ? 'warn' : 'ok'}>{status}</Txt>}
          <Txt kind="small" color="muted">
            {`${t.charge} ${formatMoney(line.chargeCents)} · ${t.capital} ${formatMoney(line.capitalCents)} · ${t.balance} ${formatMoney(line.balanceCents)}`}
          </Txt>
        </View>
      </Pressable>
      {half && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: theme.accentSoft }}>
          <Icon name="gavel" color="accent" size={20} />
          <Txt kind="small" style={{ flex: 1, fontWeight: '600' }}>{t.halfMark}</Txt>
        </View>
      )}
    </>
  );
}
