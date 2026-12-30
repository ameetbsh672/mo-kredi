import { check, schedule, toKey, type Deal, type Result, type State } from './deal';
import { fmt, formatDate, formatMoney, formatRate, type Strings } from './i18n';
import { CHECKED_ON } from './rules';

export const dealName = (t: Strings, d: Deal) => d.item || `${t.newDeal} ${formatMoney(d.cashCents)}`;

export type Verdict = { text: string; bad: boolean };
/** What the result says, in words. The app never says that a shop breaks the law. */
export function verdicts(t: Strings, r: Result): Verdict[] {
  const out: Verdict[] = [];
  const c = r.cap?.cap ?? 0;
  if (r.level) out.push({ text: fmt(t[`level_${r.level}`], { c }), bad: r.level === 'over' });
  else out.push({ text: t.noCap, bad: false });
  if (r.rateWithFees !== null) {
    const over = r.levelWithFees === 'over' && r.level !== 'over';
    out.push({ text: over ? fmt(t.feesOver, { c }) : t.feesNote, bad: over });
  }
  out.push({ text: fmt(r.lengthOk ? t.lengthOk : t.lengthOver, { n: r.maxMonths }), bad: !r.lengthOk });
  if (!r.depositOk) out.push({ text: fmt(t.depositOver, { x: formatMoney(r.minDepositCents) }), bad: true });
  return out;
}

/** The figures under the rate, as label and value. */
export function resultRows(t: Strings, r: Result): [string, string][] {
  const rows: [string, string][] = [];
  if (r.rateWithFees !== null) rows.push([t.withFees, formatRate(t, r.rateWithFees)]);
  rows.push([t.totalPaid, formatMoney(r.totalCents)], [t.cost, formatMoney(r.costCents)]);
  if (r.cap && r.fairCents !== null) {
    rows.push([fmt(t.fair, { c: r.cap.cap }), formatMoney(r.fairCents)]);
    if (r.level === 'over') rows.push([t.extra, formatMoney(r.extraCents)]);
  }
  return rows;
}

/** Field labels carry the currency for typing; next to a formatted amount it would show twice. */
const plain = (label: string) => label.replace(/ \((Rs|optional|facultatif|pa oblize)\)$/, '');
export function termRows(t: Strings, lang: State['lang'], d: Deal): [string, string][] {
  return [
    [t.type, t[`type_${d.type}`]],
    [plain(t.cash), formatMoney(d.cashCents)],
    [plain(t.deposit), formatMoney(d.depositCents)],
    [plain(t.instalment), formatMoney(d.instalmentCents)],
    [t.months, String(d.months)],
    ...(d.feesCents ? [[plain(t.fees), formatMoney(d.feesCents)] as [string, string]] : []),
    [t.dealDate, formatDate(lang, d.date)],
  ];
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const cells = (tag: string, list: string[]) => `<tr>${list.map((c) => `<${tag}>${escape(c)}</${tag}>`).join('')}</tr>`;
const table = (heads: string[], rows: string[][]) =>
  `<table>${heads.length ? `<thead>${cells('th', heads)}</thead>` : ''}<tbody>${rows.map((r) => cells('td', r)).join('')}</tbody></table>`;

/** One deal as a page to share. The shop's name is there only when asked for. */
export function reportHtml(t: Strings, s: State, d: Deal, withSeller: boolean) {
  const r = check(d, s.rates);
  if (!r) throw new Error('Nothing to share');
  const day = (key: string | null) => (key ? formatDate(s.lang, key) : '');
  const head = [
    d.item,
    withSeller && d.seller,
    fmt(t.pdfMade, { d: day(toKey(new Date())) }),
    fmt(t.ratesChecked, { d: day(CHECKED_ON) }),
  ];
  return `<!doctype html><html lang="${s.lang}"><head><meta charset="utf-8"><style>
    @page { margin: 16mm }
    body { font-family: sans-serif; font-size: 10pt; color: #111 }
    h1 { font-size: 18pt; margin: 0 0 4pt } h2 { font-size: 13pt; margin: 16pt 0 4pt; break-after: avoid } p { margin: 0 0 6pt }
    .muted { color: #444 } .rate { font-size: 26pt; font-weight: bold; margin: 10pt 0 4pt }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8pt }
    th, td { text-align: left; padding: 4pt 5pt; border-bottom: 1px solid #ccc; vertical-align: top }
    thead { display: table-header-group } tr { break-inside: avoid }
  </style></head><body>
    <h1>${escape(d.type === 'hire' ? t.pdfTitle : t.pdfTitleCredit)}</h1>
    <p class="muted">${escape(head.filter(Boolean).join(' · '))}</p>
    <p class="rate">${escape(`${t.yearlyRate}: ${formatRate(t, r.rate)}`)}</p>
    ${verdicts(t, r).map((v) => `<p>${escape(v.text)}</p>`).join('')}
    ${table([], [...termRows(t, s.lang, d), ...resultRows(t, r)])}
    <h2>${escape(t.schedule)}</h2>
    <p class="muted">${escape(t.scheduleHint)}</p>
    ${table(
      ['', ...(d.firstDue ? [t.datePdf] : []), plain(t.instalment), t.charge, t.capital, t.balance],
      schedule(d).map((x) => [
        String(x.n),
        ...(d.firstDue ? [day(x.due)] : []),
        formatMoney(d.instalmentCents),
        formatMoney(x.chargeCents),
        formatMoney(x.capitalCents),
        formatMoney(x.balanceCents),
      ]),
    )}
    <p class="muted">${escape(t.pdfNote)}</p>
  </body></html>`;
}
