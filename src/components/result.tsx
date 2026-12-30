import { View } from 'react-native';

import type { Result } from '@/lib/deal';
import { fmt, formatDate, formatRate } from '@/lib/i18n';
import { resultRows, verdicts } from '@/lib/report';
import { CHECKED_ON } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { Card, Icon, Meter, Row, Txt } from './ui';

export function ResultCard({ result: r }: { result: Result }) {
  const { t } = useStore();
  const color = r.level === 'over' ? 'warn' : r.level ? 'ok' : 'ink';
  return (
    <Card>
      <View accessible accessibilityLiveRegion="polite">
        <Txt color="muted">{t.yearlyRate}</Txt>
        <Txt color={color} style={{ fontSize: 40, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
          {formatRate(t, r.rate)}
        </Txt>
      </View>
      {/* The cap sits a third of the way along. */}
      {!!r.cap?.cap && <Meter value={r.rate / (r.cap.cap * 3)} mark={1 / 3} color={color} />}
      {verdicts(t, r).map((v) => (
        <View key={v.text} style={{ flexDirection: 'row', gap: 10 }}>
          <Icon name={v.bad ? 'flag' : 'info'} color={v.bad ? 'warn' : 'muted'} size={22} />
          <Txt style={{ flex: 1, fontWeight: v.bad ? '600' : '400' }}>{v.text}</Txt>
        </View>
      ))}
      <View style={{ gap: 8 }}>
        {resultRows(t, r).map(([label, value]) => <Row key={label} label={label} value={value} />)}
      </View>
    </Card>
  );
}

/** Goes under every result that uses a rate. */
export function RatesFooter() {
  const { state, t } = useStore();
  return (
    <Txt kind="small" color="muted">
      {`${fmt(t.ratesChecked, { d: formatDate(state.lang, CHECKED_ON) })}. ${t.disclaimer}`}
    </Txt>
  );
}
