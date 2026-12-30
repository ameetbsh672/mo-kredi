import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { makeBackup, readBackup, toKey, type Deal, type State } from './deal';
import type { Strings } from './i18n';
import { reportHtml } from './report';

export async function shareDeal(t: Strings, s: State, deal: Deal, withSeller: boolean) {
  // A4, in points.
  const { uri } = await Print.printToFileAsync({ html: reportHtml(t, s, deal, withSeller), width: 595, height: 842 });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: t.share });
}

export async function shareBackup(t: Strings, s: State) {
  const file = new File(Paths.cache, `mo-kredi-${toKey(new Date())}.json`);
  file.create({ overwrite: true });
  await file.write(makeBackup(s));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: t.saveBackup });
}

/** null when the user closes the picker. Throws when the file is not a valid backup. */
export async function pickBackup() {
  const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
  return picked.canceled ? null : readBackup(await picked.result.text());
}
