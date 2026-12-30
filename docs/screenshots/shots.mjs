const day = 86400000;
const key = (offset) => {
  const d = new Date(Date.now() + offset * day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const base = { type: 'hire', seller: '', feesCents: 0, date: key(-1), status: 'quote', firstDue: null, payments: [] };
const deals = [
  { ...base, id: 'sofa', item: 'Sofa', cashCents: 3200000, depositCents: 800000, instalmentCents: 112976, months: 24, date: key(-170), status: 'active', firstDue: key(-140),
    payments: [1, 2, 3, 4].map((n) => ({ n, paidDate: key(-140 + (n - 1) * 30), cents: 112976 })) },
  { ...base, id: 'fridge', item: 'Fridge', seller: 'Shop A', cashCents: 2000000, depositCents: 0, instalmentCents: 100000, months: 24 },
  { ...base, id: 'fridge2', item: 'Fridge, Shop B', seller: 'Shop B', cashCents: 2100000, depositCents: 300000, instalmentCents: 84732, months: 24, feesCents: 50000 },
];
const state = { lang: 'en', remind: 3, deals, rates: [{ id: 'r', cap: 11, late: 2, effectiveDate: key(200), source: 'Example' }] };
const saved = { 'mo-kredi/state': state };
const withLang = (lang) => ({ 'mo-kredi/state': { ...state, lang } });
const typed = [
  { type: '20000', into: 'Cash price (Rs)' },
  { type: '1000', into: 'Monthly instalment (Rs)' },
  { type: '24', into: 'Number of months' },
];

export default {
  storage: saved,
  shots: [
    { name: 'check-empty', path: '/', storage: {}, height: 1200 },
    { name: 'check', path: '/', steps: typed, height: 1760, readme: 'The real yearly rate' },
    { name: 'deals', path: '/deals' },
    { name: 'deals-empty', path: '/deals', storage: {} },
    { name: 'deal', path: '/deal?id=fridge2', height: 1300 },
    { name: 'tracker', path: '/deal?id=sofa', height: 2700, readme: 'Payments and the halfway point' },
    { name: 'compare', path: '/compare', readme: 'Deals side by side' },
    { name: 'rights', path: '/rights', height: 1560, readme: 'Your rights, with sections' },
    { name: 'settings', path: '/settings', height: 1400 },
    { name: 'deal-form', path: '/deal-form?id=sofa', height: 1500 },
    { name: 'track', path: '/track?id=fridge' },
    { name: 'payment', path: '/payment?id=sofa&n=5' },
    { name: 'cap-form', path: '/cap-form?id=r' },
    { name: 'dark-fr', path: '/deal?id=fridge2', storage: withLang('fr'), dark: true, height: 1300 },
    { name: 'rights-mfe', path: '/rights', storage: withLang('mfe'), height: 1600 },
  ],
};
