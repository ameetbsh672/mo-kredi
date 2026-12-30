import * as Notifications from 'expo-notifications';

import { fromKey, remindersFor, toKey, type State } from './deal';
import { fmt, formatDate, formatMoney, strings } from './i18n';

const CHANNEL = 'instalments';
const HOUR = 9;
const supported = process.env.EXPO_OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel(name: string) {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name,
    // eslint-disable-next-line import/namespace -- it exists; the rule misses compiled enums
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function askPermission(channelName: string) {
  if (!supported) return true;
  await ensureChannel(channelName); // Android 13 shows no prompt until a channel exists.
  return (await Notifications.requestPermissionsAsync()).granted;
}

let queue = Promise.resolve();
let latest = 0;

/** Replaces every scheduled reminder. Calls queue up, and outdated ones are skipped. */
export function syncReminders(s: State) {
  if (!supported) return;
  const turn = ++latest;
  const t = strings[s.lang];
  queue = queue
    .then(async () => {
      if (turn !== latest) return;
      await ensureChannel(t.reminders);
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const { deal, due, on } of remindersFor(s, toKey(new Date()))) {
        if (turn !== latest) return;
        const date = fromKey(on);
        date.setHours(HOUR);
        if (date.getTime() < Date.now() + 5_000) continue;
        await Notifications.scheduleNotificationAsync({
          content: {
            title: fmt(t.noteTitle, { d: formatDate(s.lang, due) }),
            body: [deal.item, formatMoney(deal.instalmentCents)].filter(Boolean).join(' · '),
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
        });
      }
    })
    .catch((e) => console.warn('Could not set reminders', e));
}
