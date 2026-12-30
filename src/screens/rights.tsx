import { Alert, Linking } from 'react-native';

import { RatesFooter } from '@/components/result';
import { Screen } from '@/components/screen';
import { Btn, Card, Txt } from '@/components/ui';
import { capOn } from '@/lib/deal';
import { fmt, type Strings } from '@/lib/i18n';
import { ACT_URL, CAP_URL, LIMITS, REGULATIONS_URL } from '@/lib/rules';
import { useStore, useToday } from '@/lib/store';

type Note = { key: Extract<keyof Strings, `r_${string}`>; section?: string; regulation?: string };
const groups: { title: 'before' | 'during' | 'trouble'; notes: Note[] }[] = [
  {
    title: 'before',
    notes: [
      { key: 'r_label', section: '4(1)', regulation: '8' },
      { key: 'r_cap', regulation: '4, 5' },
      { key: 'r_schedule', regulation: '6' },
      { key: 'r_fees', section: '4(5), 4(6)' },
      { key: 'r_length', section: '4(3), 4(4)' },
    ],
  },
  {
    title: 'during',
    notes: [
      { key: 'r_late', regulation: '7' },
      { key: 'r_end', section: '5' },
      { key: 'r_endCredit', section: '5A' },
      { key: 'r_statement', section: '7' },
    ],
  },
  {
    title: 'trouble',
    notes: [
      { key: 'r_half', section: '11' },
      { key: 'r_home', section: '6' },
      { key: 'r_creditGoods', section: '11A, 24(2)' },
      { key: 'r_quality', section: '9' },
    ],
  },
];

export function RightsScreen() {
  const { state, t } = useStore();
  const cap = capOn(state.rates, useToday());
  const values = { c: cap?.cap ?? 0, l: (cap?.cap ?? 0) + (cap?.late ?? 0), h: LIMITS.hire.maxMonths, k: LIMITS.credit.maxMonths };
  const open = (url: string) => () => Linking.openURL(url).catch(() => Alert.alert(t.failed));
  return (
    <Screen title={t.rightsTitle}>
      <Txt color="muted">{t.rightsIntro}</Txt>
      {groups.map((g) => (
        <Card key={g.title}>
          <Txt kind="heading" accessibilityRole="header">{t[g.title]}</Txt>
          {g.notes.map((n) => (
            <Txt key={n.key} style={{ lineHeight: 23 }}>
              {`${fmt(t[n.key], values)} `}
              <Txt kind="small" color="muted">
                {`(${[n.section && fmt(t.section, { s: n.section }), n.regulation && fmt(t.regulation, { s: n.regulation })].filter(Boolean).join('; ')})`}
              </Txt>
            </Txt>
          ))}
        </Card>
      ))}
      <Card>
        <Txt kind="heading">{t.sources}</Txt>
        <Btn icon="open_in_new" label={t.openAct} onPress={open(ACT_URL)} />
        <Btn icon="open_in_new" label={t.openRegulations} onPress={open(REGULATIONS_URL)} />
        <Btn icon="open_in_new" label={t.openCap} onPress={open(CAP_URL)} />
      </Card>
      <RatesFooter />
    </Screen>
  );
}
