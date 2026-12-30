import { useState } from 'react';

import { REMIND_DAYS } from '@/lib/deal';
import { askPermission } from '@/lib/reminders';
import { useStore } from '@/lib/store';
import { Card, Choices, Txt } from './ui';

export function ReminderChoice() {
  const { state, t, update } = useStore();
  const [blocked, setBlocked] = useState(false);
  const choose = async (days: number) => {
    const on = days >= 0;
    const allowed = !on || (await askPermission(t.reminders).catch(() => false));
    setBlocked(!allowed);
    if (allowed) update((s) => ({ ...s, remind: on ? days : null }));
  };
  return (
    <Card>
      <Txt kind="heading">{t.reminders}</Txt>
      <Txt color="muted">{t.remindersHint}</Txt>
      <Choices
        label={t.reminders}
        value={state.remind ?? -1}
        onChange={choose}
        options={[{ value: -1, label: t.remindOff }, ...REMIND_DAYS.map((n) => ({ value: n as number, label: t[`remind_${n}`] }))]}
      />
      {blocked && <Txt color="warn" accessibilityLiveRegion="polite">{t.remindBlocked}</Txt>}
    </Card>
  );
}
