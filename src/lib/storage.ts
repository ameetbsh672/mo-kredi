import { openDatabaseAsync, type SQLiteBindValue, type SQLiteDatabase } from 'expo-sqlite';

import { checkState, type State } from './deal';

const VERSION = 1;
const TABLES = ['setting', 'payment', 'deal', 'cap_rate'];
const SCHEMA = `
  CREATE TABLE setting (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE deal (
    id TEXT PRIMARY KEY NOT NULL, position INTEGER NOT NULL, item TEXT NOT NULL, seller TEXT NOT NULL, type TEXT NOT NULL,
    cash_cents INTEGER NOT NULL, deposit_cents INTEGER NOT NULL, instalment_cents INTEGER NOT NULL,
    months INTEGER NOT NULL, fees_cents INTEGER NOT NULL, date TEXT NOT NULL, status TEXT NOT NULL, first_due_date TEXT
  );
  CREATE TABLE payment (
    deal TEXT NOT NULL REFERENCES deal(id), number INTEGER NOT NULL, paid_date TEXT NOT NULL,
    amount_cents INTEGER NOT NULL, PRIMARY KEY (deal, number)
  );
  CREATE TABLE cap_rate (
    id TEXT PRIMARY KEY NOT NULL, cap REAL NOT NULL, late REAL NOT NULL, effective_date TEXT NOT NULL, source TEXT NOT NULL
  );
`;

let opening: Promise<SQLiteDatabase> | null = null;
function database() {
  opening ??= open().catch((e) => {
    opening = null; // so "Try again" really tries again
    throw e;
  });
  return opening;
}
async function open() {
  const db = await openDatabaseAsync('mo-kredi.db');
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version > VERSION) throw new Error('Data is from a newer version of the app');
  if (version < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(SCHEMA);
      await db.execAsync(`PRAGMA user_version = ${VERSION}`);
    });
  }
  return db;
}

/** null on first launch. Throws when saved data cannot be read. */
export async function loadState(): Promise<State | null> {
  const db = await database();
  const settings = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM setting');
  const setting = (key: string) => settings.find((x) => x.key === key)?.value;
  const lang = setting('lang');
  if (!lang) return null;
  const remind = setting('remind');
  const deals = await db.getAllAsync<{ id: string }>(
    `SELECT id, item, seller, type, cash_cents AS cashCents, deposit_cents AS depositCents,
      instalment_cents AS instalmentCents, months, fees_cents AS feesCents, date, status,
      first_due_date AS firstDue FROM deal ORDER BY position`,
  );
  const payments = await db.getAllAsync<{ deal: string }>(
    'SELECT deal, number AS n, paid_date AS paidDate, amount_cents AS cents FROM payment ORDER BY deal, number',
  );
  return checkState({
    lang,
    remind: remind === undefined ? null : Number(remind),
    deals: deals.map((d) => ({
      ...d,
      payments: payments.filter((p) => p.deal === d.id).map(({ deal: _, ...p }) => p),
    })),
    rates: await db.getAllAsync('SELECT id, cap, late, effective_date AS effectiveDate, source FROM cap_rate'),
  });
}

/** Writes everything in one transaction: it all lands, or none of it does. */
export async function saveState(s: State) {
  const db = await database();
  await db.withTransactionAsync(async () => {
    for (const table of TABLES) await db.execAsync(`DELETE FROM ${table}`);
    const insert = async (table: string, rows: SQLiteBindValue[][]) => {
      if (!rows.length) return;
      const statement = await db.prepareAsync(`INSERT INTO ${table} VALUES (${rows[0].map(() => '?').join(', ')})`);
      try {
        for (const row of rows) await statement.executeAsync(row);
      } finally {
        await statement.finalizeAsync();
      }
    };
    await insert('setting', [['lang', s.lang], ...(s.remind === null ? [] : [['remind', String(s.remind)]])]);
    await insert('deal', s.deals.map((d, i) => [
      d.id, i, d.item, d.seller, d.type, d.cashCents, d.depositCents, d.instalmentCents, d.months, d.feesCents,
      d.date, d.status, d.firstDue,
    ]));
    await insert('payment', s.deals.flatMap((d) => d.payments.map((p) => [d.id, p.n, p.paidDate, p.cents])));
    await insert('cap_rate', s.rates.map((r) => [r.id, r.cap, r.late, r.effectiveDate, r.source]));
  });
}
