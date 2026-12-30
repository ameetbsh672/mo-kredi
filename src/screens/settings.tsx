import { router } from 'expo-router';
import { Alert } from 'react-native';

import { LanguageChoice } from '@/components/language-choice';
import { ReminderChoice } from '@/components/reminder-choice';
import { RatesFooter } from '@/components/result';
import { Screen } from '@/components/screen';
import { Btn, Card, ListItem, Row, Txt } from '@/components/ui';
import { emptyState } from '@/lib/deal';
import { pickBackup, shareBackup } from '@/lib/files';
import { confirm } from '@/lib/forms';
import { fmt, formatDate } from '@/lib/i18n';
import { CAP_RATES, type CapRate } from '@/lib/rules';
import { useStore } from '@/lib/store';

export function SettingsScreen() {
  const { state, t, update } = useStore();
  const value = (r: CapRate) => fmt(t.capValue, { c: r.cap, l: r.late });
  const detail = (r: CapRate) => [fmt(t.fromDate, { d: formatDate(state.lang, r.effectiveDate) }), r.source].filter(Boolean).join(' · ');

  const save = () => shareBackup(t, state).catch(() => Alert.alert(t.failed));
  const restore = async () => {
    try {
      const next = await pickBackup();
      if (!next) return;
      confirm(t, t.restoreAsk, t.restoreAskText, t.replace, () => {
        update(() => next);
        Alert.alert(t.restored);
      });
    } catch {
      Alert.alert(t.badBackup);
    }
  };
  const erase = () => confirm(t, t.eraseAsk, t.cannotUndo, t.delete, () => update((s) => emptyState(s.lang)));

  return (
    <Screen title={t.tabSettings}>
      <Card>
        <Txt kind="heading">{t.language}</Txt>
        <LanguageChoice />
      </Card>
      <ReminderChoice />
      <Card>
        <Txt kind="heading">{t.capTitle}</Txt>
        <Txt kind="small" color="muted">{t.capHint}</Txt>
        {[...state.rates].sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate)).map((r) => (
          <ListItem key={r.id} title={value(r)} detail={detail(r)} onPress={() => router.push({ pathname: '/cap-form', params: { id: r.id } })} />
        ))}
        {CAP_RATES.map((r) => <Row key={r.id} label={detail(r)} value={value(r)} />)}
        <Btn label={t.addCap} icon="add" onPress={() => router.push('/cap-form')} />
      </Card>
      <Card>
        <Txt kind="heading">{t.backup}</Txt>
        <Txt color="muted">{t.backupHint}</Txt>
        <Btn label={t.saveBackup} icon="save" onPress={save} />
        <Btn label={t.restore} icon="upload_file" onPress={restore} />
      </Card>
      <Btn kind="danger" label={t.erase} onPress={erase} />
      <Txt kind="small" color="muted">{t.about}</Txt>
      <RatesFooter />
    </Screen>
  );
}
