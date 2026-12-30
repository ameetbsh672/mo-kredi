// All the calculations and the saved data. No React or native imports, so the tests run in Node.
import { CAP_RATES, LIMITS, TOLERANCE, type CapRate } from './rules.ts';

export type Lang = 'en' | 'fr' | 'mfe';
export type DealType = 'hire' | 'credit';

/** The figures a shop quotes. */
export type Terms = {
  type: DealType;
  cashCents: number;
  depositCents: number;
  instalmentCents: number;
  months: number;
  /** Paid on top of the instalments. */
  feesCents: number;
  /** Day of the deal: picks the cap in force. */
  date: string;
};
export type Payment = { n: number; paidDate: string; cents: number };
export type Deal = Terms & {
  id: string;
  item: string;
  seller: string;
  status: 'quote' | 'active' | 'ended';
  /** Set once the deal is tracked. */
  firstDue: string | null;
  payments: Payment[];
};

export const REMIND_DAYS = [0, 1, 3, 7] as const;
export type State = {
  lang: Lang;
  /** Days before the due date, or null for no reminders. */
  remind: number | null;
  deals: Deal[];
  /** Newer caps added by the user. */
  rates: CapRate[];
};
export const emptyState = (lang: Lang): State => ({ lang, remind: null, deals: [], rates: [] });

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
/** Replaces the item with the same id in place, or adds it at the end. */
export const put = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
export const drop = <T extends { id: string }>(list: T[], id: string) => list.filter((x) => x.id !== id);

// ---- Dates ----

const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Noon, so no clock change can move it to another day. */
export function fromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export const validDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && toKey(fromKey(v)) === v;
/** The same day n months later, or the last day of a shorter month. */
export function addMonths(date: string, n: number) {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(y, m + n, 0, 12).getDate();
  return toKey(new Date(y, m - 1 + n, Math.min(d, last), 12));
}
export function addDays(date: string, n: number) {
  const d = fromKey(date);
  d.setDate(d.getDate() + n);
  return toKey(d);
}
export const daysBetween = (from: string, to: string) =>
  Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000);

// ---- Numbers ----

/** Reads "17,745", "17 745.50" and "17745,50". null when it is not a positive number or zero. */
export function parseNumber(text: string): number | null {
  let s = text.replace(/[\s\u00a0\u202f]/g, '');
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
export function parseMoney(text: string): number | null {
  const n = parseNumber(text);
  return n === null || n > 9_999_999 ? null : roundCents(n * 100);
}
/** Half a cent goes up, even when binary arithmetic lands a hair below it. */
const roundCents = (n: number) => Math.round(n + 1e-6);

// ---- The rate ----

/** What n equal payments are worth today at a monthly rate r. */
const presentValue = (instalment: number, months: number, r: number) =>
  r === 0 ? instalment * months : (instalment * (1 - (1 + r) ** -months)) / r;

export const MAX_YEARLY = 240;
const MAX_MONTHLY = MAX_YEARLY / 1200;

/**
 * The monthly rate, or 'low' when the instalments do not even repay the amount,
 * or 'high' above 20% a month. The Regulations of 2000 define the monthly rate as APR / 12.
 */
export function monthlyRate(owed: number, instalment: number, months: number): number | 'low' | 'high' {
  const total = instalment * months;
  if (total < owed) return 'low';
  if (total === owed) return 0;
  if (presentValue(instalment, months, MAX_MONTHLY) > owed) return 'high';
  let low = 0;
  let high = MAX_MONTHLY;
  // 60 halvings is far finer than the Rs 0.01 the result needs.
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (presentValue(instalment, months, mid) > owed) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The instalment that costs exactly this yearly rate. */
export function instalmentAt(owed: number, months: number, yearly: number) {
  const r = yearly / 1200;
  return roundCents(r === 0 ? owed / months : (owed * r) / (1 - (1 + r) ** -months));
}

export const capOn = (rates: CapRate[], date: string): CapRate | null =>
  [...CAP_RATES, ...rates].reduce<CapRate | null>(
    (best, r) => (r.effectiveDate <= date && (!best || r.effectiveDate >= best.effectiveDate) ? r : best),
    null,
  );

/** The total price in the Act: deposit and instalments, without other fees (s. 4(6)). */
export const priceOf = (d: Terms) => d.depositCents + d.instalmentCents * d.months;

export type Problem = 'deposit' | 'low' | 'fees';
/** Why the figures cannot be right, or null. */
export function problemWith(d: Terms): Problem | null {
  const owed = d.cashCents - d.depositCents;
  if (owed <= 0) return 'deposit';
  if (d.instalmentCents * d.months < owed) return 'low';
  if (d.feesCents >= owed) return 'fees';
  return null;
}

export type Level = 'under' | 'at' | 'over';
export type Result = {
  /** Yearly percent from the instalments alone. Infinity above MAX_YEARLY. */
  rate: number;
  /** The same with the fees counted, or null when there are none. */
  rateWithFees: number | null;
  cap: CapRate | null;
  level: Level | null;
  levelWithFees: Level | null;
  totalCents: number;
  costCents: number;
  /** Instalment at exactly the cap. */
  fairCents: number | null;
  /** Paid over the whole deal beyond that instalment. */
  extraCents: number;
  maxMonths: number;
  lengthOk: boolean;
  minDepositCents: number;
  depositOk: boolean;
};

/** null when the figures have a problem. */
export function check(d: Terms, rates: CapRate[]): Result | null {
  if (problemWith(d)) return null;
  const owed = d.cashCents - d.depositCents;
  const yearly = (principal: number) => {
    const r = monthlyRate(principal, d.instalmentCents, d.months);
    return typeof r === 'number' ? r * 1200 : Infinity;
  };
  const cap = capOn(rates, d.date);
  const levelOf = (rate: number): Level | null =>
    !cap ? null : rate > cap.cap + TOLERANCE ? 'over' : rate < cap.cap - TOLERANCE ? 'under' : 'at';
  const rate = yearly(owed);
  // Fees are paid on top, so the buyer has really borrowed that much less.
  const rateWithFees = d.feesCents ? yearly(owed - d.feesCents) : null;
  const totalCents = priceOf(d) + d.feesCents;
  const fairCents = cap && instalmentAt(owed, d.months, cap.cap);
  const limits = LIMITS[d.type];
  const minDepositCents = Math.ceil((d.cashCents * limits.minDepositPercent) / 100);
  return {
    rate,
    rateWithFees,
    cap,
    level: levelOf(rate),
    levelWithFees: rateWithFees === null ? null : levelOf(rateWithFees),
    totalCents,
    costCents: totalCents - d.cashCents,
    fairCents,
    extraCents: fairCents === null ? 0 : Math.max(0, d.instalmentCents - fairCents) * d.months,
    maxMonths: limits.maxMonths,
    lengthOk: d.months <= limits.maxMonths,
    minDepositCents,
    depositOk: d.depositCents >= minDepositCents,
  };
}
/** Whether anything in the result needs the buyer's attention. */
export const flagged = (r: Result) => r.level === 'over' || r.levelWithFees === 'over' || !r.lengthOk || !r.depositOk;

// ---- Sliders ----

export type Range = { min: number; max: number; step: number };
/** The smallest 1, 2 or 5 times a power of ten that gives at most 200 stops. */
function niceStep(span: number) {
  const rough = Math.max(1, span / 200);
  const power = 10 ** Math.floor(Math.log10(rough));
  return power * ([1, 2, 5, 10].find((k) => k * power >= rough) ?? 10);
}
/** Whole steps, and always min < max: the Android slider crashes otherwise. */
function rangeOf(low: number, high: number): Range {
  const step = niceStep(high - low);
  const min = Math.ceil(low / step) * step;
  return { min, max: Math.max(min + step, Math.floor(high / step) * step), step };
}

const SLIDER_MAX_YEARLY = 60;
const SLIDER_MAX_FEES = 0.2;
/** What each slider covers, in rupees and months. Money is null until there is a cash price. Typing can go beyond. */
export function sliderRanges(d: { type: DealType; cashCents: number | null; depositCents: number; months: number | null }) {
  const { maxMonths } = LIMITS[d.type];
  const months: Range = { min: 1, max: maxMonths, step: 1 };
  if (!d.cashCents) return { months, deposit: null, instalment: null, fees: null };
  const cash = d.cashCents / 100;
  const owed = cash - d.depositCents / 100;
  const n = d.months ?? maxMonths;
  return {
    months,
    deposit: rangeOf(0, cash * 0.9),
    // From no charges at all to far above the cap.
    instalment: owed > 0 ? rangeOf(owed / n, instalmentAt(owed * 100, n, SLIDER_MAX_YEARLY) / 100) : null,
    fees: owed > 0 ? rangeOf(0, Math.min(cash * SLIDER_MAX_FEES, owed * 0.9)) : null,
  };
}
/** The stop nearest to where the thumb is. */
export const snap = (value: number, r: Range) =>
  Math.min(r.max, Math.max(r.min, r.min + Math.round((value - r.min) / r.step) * r.step));

// ---- Tracking ----

export type Row = {
  n: number;
  due: string | null;
  /** The part of the instalment that is a charge, and the part that repays the price. */
  chargeCents: number;
  capitalCents: number;
  balanceCents: number;
  payment: Payment | null;
};

/** The payment schedule in the form the Regulations give (Second Schedule). */
export function schedule(d: Deal): Row[] {
  const owed = d.cashCents - d.depositCents;
  const solved = monthlyRate(owed, d.instalmentCents, d.months);
  const r = typeof solved === 'number' ? solved : MAX_MONTHLY;
  let balance = owed;
  return Array.from({ length: d.months }, (_, i) => {
    const n = i + 1;
    const before = Math.round(balance);
    balance = n === d.months ? 0 : Math.max(0, balance * (1 + r) - d.instalmentCents);
    const after = Math.round(balance);
    const capitalCents = before - after;
    return {
      n,
      due: d.firstDue && addMonths(d.firstDue, i),
      chargeCents: d.instalmentCents - capitalCents,
      capitalCents,
      balanceCents: after,
      payment: d.payments.find((p) => p.n === n) ?? null,
    };
  });
}

export type Progress = {
  paidCents: number;
  priceCents: number;
  halfCents: number;
  halfPaid: boolean;
  /** The instalment that reaches half if all are paid as planned. 0 when the deposit does. */
  halfAt: number;
  next: Row | null;
  /** Unpaid instalments whose date has passed. */
  overdue: Row[];
  /** Highest late charge so far on those. */
  lateCents: number;
  /** Price left to repay without future charges (s. 5(5) and 5A), or null when it cannot be worked out. */
  settleCents: number | null;
  done: boolean;
};

export function progress(d: Deal, rates: CapRate[], today: string): Progress {
  const rows = schedule(d);
  const priceCents = priceOf(d);
  const halfCents = priceCents / 2;
  const paidCents = d.payments.reduce((sum, p) => sum + p.cents, d.depositCents);
  const unpaid = rows.filter((r) => !r.payment);
  const overdue = unpaid.filter((r) => r.due !== null && r.due < today);
  const cap = capOn(rates, d.date);
  const late = overdue.reduce(
    (sum, r) => sum + (d.instalmentCents * ((cap?.cap ?? 0) + (cap?.late ?? 0)) * daysBetween(r.due!, today)) / 36_500,
    0,
  );
  const r = monthlyRate(d.cashCents - d.depositCents, d.instalmentCents, d.months);
  const owed = [...d.payments]
    .sort((a, b) => a.n - b.n)
    .reduce((left, p) => left * (1 + (typeof r === 'number' ? r : 0)) - p.cents, d.cashCents - d.depositCents);
  return {
    paidCents,
    priceCents,
    halfCents,
    halfPaid: paidCents >= halfCents,
    halfAt: Math.max(0, Math.ceil((halfCents - d.depositCents) / d.instalmentCents)),
    next: unpaid[0] ?? null,
    overdue,
    lateCents: Math.round(late),
    settleCents: typeof r === 'number' ? Math.max(0, Math.round(owed)) : null,
    done: unpaid.length === 0,
  };
}

/** Edited figures can shorten a deal: payments past its end go away. */
export const trimPayments = (d: Deal): Deal => ({ ...d, payments: d.payments.filter((p) => p.n <= d.months) });

export type Reminder = { deal: Deal; due: string; on: string };
/** The next reminders, soonest first. */
export function remindersFor(s: State, today: string, max = 60): Reminder[] {
  const { remind } = s;
  if (remind === null) return [];
  return s.deals
    .filter((d) => d.status === 'active')
    .flatMap((deal) =>
      schedule(deal)
        .filter((r) => !r.payment && r.due !== null)
        .map((r) => ({ deal, due: r.due!, on: addDays(r.due!, -remind) })),
    )
    .filter((r) => r.on >= today)
    .sort((a, b) => a.on.localeCompare(b.on))
    .slice(0, max);
}

// ---- Saved data and backup ----

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown, min = 0, max = 1e12) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isWhole = (min: number, max = 1e12) => (v: unknown) => isNumber(v, min, max) && Number.isInteger(v);
const isText = (v: unknown) => typeof v === 'string';
const orNull = (test: (v: unknown) => boolean) => (v: unknown) => v === null || test(v);
const oneOf = (list: readonly unknown[]) => (v: unknown) => list.includes(v);

type Shape = Record<string, (v: unknown) => boolean>;
const fits = (shape: Shape) => (v: unknown) => isObject(v) && Object.entries(shape).every(([k, test]) => test(v[k]));
const listOf = (shape: Shape) => (v: unknown) => Array.isArray(v) && v.every(fits(shape));

export const MAX_MONTHS = 120;
const isMonthNumber = isWhole(1, MAX_MONTHS);
const stateShape: Shape = {
  lang: oneOf(['en', 'fr', 'mfe']),
  remind: orNull(oneOf(REMIND_DAYS)),
  deals: listOf({
    id: isText,
    item: isText,
    seller: isText,
    type: oneOf(['hire', 'credit']),
    cashCents: isWhole(1),
    depositCents: isWhole(0),
    instalmentCents: isWhole(1),
    months: isMonthNumber,
    feesCents: isWhole(0),
    date: validDate,
    status: oneOf(['quote', 'active', 'ended']),
    firstDue: orNull(validDate),
    payments: listOf({ n: isMonthNumber, paidDate: validDate, cents: isWhole(0) }),
  }),
  rates: listOf({
    id: isText,
    cap: (v) => isNumber(v, 0, 100),
    late: (v) => isNumber(v, 0, 100),
    effectiveDate: validDate,
    source: isText,
  }),
};

/** Throws when the data is not a state this version can use. */
export function checkState(v: unknown): State {
  if (!fits(stateShape)(v)) throw new Error('Not a valid state');
  const s = v as State;
  const unique = (list: unknown[]) => new Set(list).size === list.length;
  if (!unique(s.deals.map((d) => d.id)) || !unique(s.rates.map((r) => r.id))) throw new Error('Duplicate records');
  for (const d of s.deals) {
    if (problemWith(d) || !unique(d.payments.map((p) => p.n)) || d.payments.some((p) => p.n > d.months)) {
      throw new Error('Bad deal');
    }
    if (d.status !== 'quote' && !d.firstDue) throw new Error('Tracked deal without a date');
  }
  return s;
}

const APP = 'mo-kredi';
export const makeBackup = (state: State) => JSON.stringify({ app: APP, version: 1, state });
export function readBackup(text: string): State {
  const data: unknown = JSON.parse(text);
  if (!isObject(data) || data.app !== APP || data.version !== 1) throw new Error('Not a backup');
  return checkState(data.state);
}
