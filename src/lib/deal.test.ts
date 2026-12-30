/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addMonths, check, checkState, emptyState, flagged, instalmentAt, makeBackup, monthlyRate, parseMoney, problemWith,
  progress, readBackup, remindersFor, schedule, sliderRanges, snap, trimPayments, type Deal, type State,
} from './deal.ts';

const deal = (over: Partial<Deal> = {}): Deal => ({
  id: 'd', item: 'Fridge', seller: '', type: 'hire', cashCents: 2000000, depositCents: 0, instalmentCents: 94147,
  months: 24, feesCents: 0, date: '2026-12-30', status: 'quote', firstDue: null, payments: [], ...over,
});
const paid = (...ns: number[]) => ns.map((n) => ({ n, paidDate: '2027-01-31', cents: 100000 }));

test('worked examples from the spec', () => {
  for (const [instalment, rate, total, level] of [
    [94147, '12.0', 2259528, 'at'],
    [100000, '18.2', 2400000, 'over'],
    [110000, '28.2', 2640000, 'over'],
  ] as const) {
    const r = check(deal({ instalmentCents: instalment }), [])!;
    assert.equal(r.rate.toFixed(1), rate);
    assert.equal(r.totalCents, total);
    assert.equal(r.costCents, total - 2000000);
    assert.equal(r.level, level);
  }
});

test('the rate reproduces the amount owed within Rs 0.01', () => {
  for (const [m, n] of [[94147, 24], [100000, 30], [1050000, 2], [2100000, 1], [40000, 120]]) {
    const r = monthlyRate(2000000, m, n) as number;
    assert.ok(Math.abs((m * (1 - (1 + r) ** -n)) / r - 2000000) < 1, `${m} x ${n}`);
  }
});

test('fair instalment at the cap, and the extra paid over it', () => {
  assert.equal(instalmentAt(2000000, 24, 12), 94147);
  assert.equal(instalmentAt(2400000, 24, 0), 100000);
  const r = check(deal({ instalmentCents: 100000 }), [])!;
  assert.equal(r.fairCents, 94147);
  assert.equal(r.extraCents, (100000 - 94147) * 24);
});

test('zero, impossible and extreme rates', () => {
  assert.equal(check(deal({ instalmentCents: 100000, months: 20 }), [])!.rate, 0);
  assert.equal(problemWith(deal({ instalmentCents: 100000, months: 19 })), 'low');
  assert.equal(check(deal({ instalmentCents: 100000, months: 19 }), []), null);
  assert.equal(problemWith(deal({ depositCents: 2000000 })), 'deposit');
  const r = check(deal({ instalmentCents: 1000000 }), [])!;
  assert.equal(r.rate, Infinity);
  assert.equal(r.level, 'over');
});

test('0.1 points of rounding are allowed', () => {
  const at = (yearly: number) => check(deal({ cashCents: 90000000, instalmentCents: instalmentAt(90000000, 24, yearly) }), [])!.level;
  assert.deepEqual([at(11.8), at(12.09), at(12.11)], ['under', 'at', 'over']);
});

test('fees change the second rate only', () => {
  const r = check(deal({ feesCents: 100000 }), [])!;
  assert.equal(r.level, 'at');
  assert.ok(r.rateWithFees! > 17 && r.rateWithFees! < 18, String(r.rateWithFees));
  assert.equal(r.levelWithFees, 'over');
  assert.equal(r.totalCents, 2359528);
  assert.ok(flagged(r));
  assert.equal(problemWith(deal({ feesCents: 2000000 })), 'fees');
});

test('length and deposit limits', () => {
  const long = (months: number) => check(deal({ months, instalmentCents: 94147 }), [])!.lengthOk;
  assert.deepEqual([long(30), long(31)], [true, false]);
  const credit = (depositCents: number, months: number) => {
    const r = check(deal({ type: 'credit', depositCents, months, instalmentCents: 200000 }), [])!;
    return [r.depositOk, r.lengthOk];
  };
  assert.deepEqual(credit(1000000, 12), [true, true]);
  assert.deepEqual(credit(999999, 13), [false, false]);
});

test('the cap depends on the day of the deal', () => {
  const rates = [{ id: 'n', cap: 20, late: 3, effectiveDate: '2027-01-01', source: '' }];
  const on = (date: string) => check(deal({ instalmentCents: 100000, date }), rates)!;
  assert.equal(on('2026-12-31').level, 'over');
  assert.equal(on('2027-01-01').level, 'under');
  assert.equal(on('2015-03-31').level, null);
  assert.equal(on('2015-04-01').level, 'over');
});

test('schedule: dates, split and closing balance', () => {
  const rows = schedule(deal({ firstDue: '2027-01-31' }));
  assert.deepEqual(rows.slice(0, 3).map((r) => r.due), ['2027-01-31', '2027-02-28', '2027-03-31']);
  assert.equal(rows[0].chargeCents, 20000); // 1% of Rs 20,000
  assert.equal(rows[0].capitalCents, 74147);
  assert.equal(rows.reduce((sum, r) => sum + r.capitalCents, 0), 2000000);
  assert.equal(rows[23].balanceCents, 0);
  assert.equal(addMonths('2027-12-31', 2), '2028-02-29');
});

test('half counts the deposit and the charges', () => {
  // Price 4,000 + 24 x 1,000 = 28,000, so half is 14,000: the 10th instalment.
  const base = deal({ depositCents: 400000, instalmentCents: 100000, status: 'active', firstDue: '2027-01-31' });
  const nine = Array.from({ length: 9 }, (_, i) => i + 1);
  assert.equal(progress(base, [], '2027-01-01').halfAt, 10);
  assert.equal(progress({ ...base, payments: paid(...nine) }, [], '2027-01-01').halfPaid, false);
  assert.equal(progress({ ...base, payments: paid(...nine, 10) }, [], '2027-01-01').halfPaid, true);
  assert.equal(progress(deal({ depositCents: 1500000, instalmentCents: 25000 }), [], '2027-01-01').halfAt, 0);
});

test('overdue, late charge and settling early', () => {
  const d = deal({ instalmentCents: 100000, status: 'active', firstDue: '2027-01-31', payments: paid(1) });
  assert.equal(progress(d, [], '2027-02-28').overdue.length, 0);
  const p = progress(d, [], '2027-03-10');
  assert.deepEqual(p.overdue.map((r) => r.n), [2]);
  assert.equal(p.lateCents, 384); // 1,000 x 14% x 10 / 365
  assert.equal(p.next?.n, 2);
  assert.equal(p.settleCents, schedule(d)[0].balanceCents);
  const all = progress({ ...d, payments: paid(...Array.from({ length: 24 }, (_, i) => i + 1)) }, [], '2029-02-01');
  assert.deepEqual([all.done, all.settleCents, all.next], [true, 0, null]);
});

test('reminders skip paid, past, ended and quoted ones', () => {
  const active = deal({ status: 'active', firstDue: '2027-01-31', payments: paid(2) });
  const s: State = {
    ...emptyState('en'), remind: 3,
    deals: [active, { ...active, id: 'e', status: 'ended' }, { ...active, id: 'q', status: 'quote' }],
  };
  const list = remindersFor(s, '2027-01-28');
  assert.deepEqual(list.slice(0, 2).map((r) => r.on), ['2027-01-28', '2027-03-28']);
  assert.equal(list.length, 23);
  assert.equal(remindersFor(s, '2027-01-29').length, 22);
  assert.equal(remindersFor({ ...s, remind: null }, '2027-01-28').length, 0);
});

test('backup round trip, and bad files are refused', () => {
  const s: State = { ...emptyState('mfe'), remind: 1, deals: [deal({ status: 'active', firstDue: '2027-01-31', payments: paid(1, 2) })] };
  assert.deepEqual(readBackup(makeBackup(s)), s);
  assert.throws(() => readBackup('{}'));
  assert.throws(() => readBackup('nope'));
  assert.throws(() => checkState({ ...s, deals: [deal({ status: 'active' })] }));
  assert.throws(() => checkState({ ...s, deals: [deal({ payments: paid(1, 1) })] }));
  assert.throws(() => checkState({ ...s, deals: [deal({ payments: paid(25) })] }));
  assert.equal(trimPayments(deal({ months: 1, payments: paid(1, 2) })).payments.length, 1);
});

test('typed amounts', () => {
  assert.deepEqual(['20,000', '941.47', '941,47', '20 000', '', '-5', 'abc'].map(parseMoney), [2000000, 94147, 94147, 2000000, null, null, null]);
});

test('slider ranges are always valid and never reach an impossible deal', () => {
  const base = { type: 'hire' as const, depositCents: 0, months: 24 };
  assert.deepEqual(sliderRanges({ ...base, cashCents: 2000000 }), {
    months: { min: 1, max: 30, step: 1 },
    deposit: { min: 0, max: 18000, step: 100 },
    instalment: { min: 835, max: 1445, step: 5 },
    fees: { min: 0, max: 4000, step: 20 },
  });
  assert.equal(sliderRanges({ ...base, cashCents: null }).deposit, null);
  assert.equal(sliderRanges({ ...base, cashCents: 100000, depositCents: 100000 }).instalment, null);
  for (const cashCents of [1, 100, 5000, 123456, 2000000, 999999900]) {
    for (const share of [0, 0.5, 0.99]) {
      for (const months of [null, 1, 12, 120]) {
        const depositCents = Math.floor(cashCents * share);
        const r = sliderRanges({ type: 'credit', cashCents, depositCents, months });
        for (const x of Object.values(r)) assert.ok(x === null || (x.min < x.max && x.step > 0), `${cashCents} ${share} ${months}`);
        const lowest = { cashCents, depositCents, instalmentCents: r.instalment!.min * 100, months: months ?? 12 };
        assert.notEqual(problemWith(deal(lowest)), 'low');
      }
    }
  }
});

test('the slider snaps to its stops', () => {
  const r = { min: 835, max: 1325, step: 5 };
  assert.deepEqual([837.4, 837.6, 0, 9999].map((v) => snap(v, r)), [835, 840, 835, 1325]);
});
